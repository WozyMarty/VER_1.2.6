// estoque.js — externalized from estoque.html

async function carregar() {
  const res = await fetch('/api/estoque');
  const dados = await res.json();
  const tbody = document.querySelector('#tabela tbody');
  tbody.innerHTML = '';

  dados.forEach(p => {
    const tr = document.createElement('tr');
    tr.dataset.id = p.id;
    const pesoVal = (p.peso_valor == null) ? '' : Number(p.peso_valor).toFixed(2);
  tr.innerHTML = `<td>${p.id}</td>
          <td>${p.codigo || ''}</td>
          <td>${p.nome}</td>
          <td>${p.pn || ''}</td>
          <td>${p.sn || ''}</td>
          <td>${p.categoria || ''}</td>
          <td>${p.setor || ''}</td>
          <td>${p.localizacao || ''}</td>
          <td>${p.quantidade ?? 0}</td>
          <td>${p.quantidade_minima ?? ''}</td>
          <td>${pesoVal}</td>
          <td>${p.peso_tipo || ''}</td>`;
    tbody.appendChild(tr);
  });
}

// Context menu and edit modal logic
let dataTableInstance = null; // will be set after DataTable init

document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.querySelector('#tabela tbody');
  const rowMenu = document.getElementById('rowMenu');
  const menuEdit = document.getElementById('menuEdit');
  let editModal = document.getElementById('editModal');
  let editForm = document.getElementById('editForm');

  let currentRowId = null;

  function hideMenu() { rowMenu.classList.remove('show'); rowMenu.setAttribute('aria-hidden','true'); }
  function showMenu(x,y) { rowMenu.style.left = x + 'px'; rowMenu.style.top = y + 'px'; rowMenu.classList.add('show'); rowMenu.setAttribute('aria-hidden','false'); }

  // If modal partial is not yet in DOM, fetch it and insert
  async function ensureModalLoaded() {
    editModal = document.getElementById('editModal');
    if (editModal && editForm) return;
    try {
      const res = await fetch('/partials/edit-modal.html');
      if (!res.ok) return;
      const html = await res.text();
      const container = document.createElement('div');
      container.innerHTML = html;
      document.body.appendChild(container);
      editModal = document.getElementById('editModal');
      editForm = document.getElementById('editForm');
      // wire cancel and form handlers after insert
      const editCancel = document.getElementById('editCancel');
      if (editCancel) editCancel.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
      // click on backdrop to close
      editModal.addEventListener('click', (ev)=>{ if (ev.target === editModal) closeModal(); });
    } catch (err) {
      console.warn('Could not load edit modal partial:', err);
    }
  }

  // Delegate right-click on tbody rows
  tbody.addEventListener('contextmenu', async (ev) => {
    const tr = ev.target.closest('tr');
    if (!tr) return;
    ev.preventDefault();
    currentRowId = tr.dataset.id;
    showMenu(ev.pageX, ev.pageY);
  });

  // click outside closes menu
  document.addEventListener('click', (ev) => {
    if (rowMenu.classList.contains('show') && !rowMenu.contains(ev.target)) hideMenu();
  });

  // Edit action opens modal populated from server
  menuEdit.addEventListener('click', async (ev) => {
    ev.preventDefault();
    hideMenu();
    if (!currentRowId) return;
    try {
      await ensureModalLoaded();
      const res = await fetch(`/api/produto/${currentRowId}`);
      if (!res.ok) throw new Error('Produto não encontrado');
      const p = await res.json();
      // populate fields
      document.getElementById('edit-id').value = p.id;
      document.getElementById('edit-id-display').value = p.id;
      document.getElementById('edit-codigo').value = p.codigo || '';
      document.getElementById('edit-nome').value = p.nome || '';
      document.getElementById('edit-pn').value = p.pn || '';
      document.getElementById('edit-sn').value = p.sn || '';
      document.getElementById('edit-categoria').value = p.categoria || '';
      document.getElementById('edit-setor').value = p.setor || '';
      document.getElementById('edit-localizacao').value = p.localizacao || '';
      document.getElementById('edit-quantidade').value = p.quantidade ?? 0;
      document.getElementById('edit-qty_min').value = p.quantidade_minima ?? '';
      document.getElementById('edit-peso_valor').value = p.peso_valor ?? '';
      // show modal with animated class
      editModal.classList.add('show');
      editModal.setAttribute('aria-hidden','false');
      // focus management: move focus to first input and trap tab
      const first = editModal.querySelector('input,select,textarea,button');
      if (first) {
        first.focus();
      }
      trapFocus(editModal);
    } catch (err) {
      alert('Erro ao carregar produto: ' + err.message);
    }
  });

  // Add Nota Fiscal menu action
  const menuAddNota = document.getElementById('menuAddNota');
  const menuViewNotas = document.getElementById('menuViewNotas');
  const uploadModal = document.getElementById('uploadModal');
  const uploadForm = document.getElementById('uploadForm');
  const uploadFile = document.getElementById('upload-file');
  const uploadMsg = document.getElementById('uploadMsg');

  const attachmentsModal = document.getElementById('attachmentsModal');
  const attachmentsList = document.getElementById('attachmentsList');
  const attachmentsClose = document.getElementById('attachmentsClose');
  const attachFileInput = document.getElementById('attach-file');
  const attachmentsMsg = document.getElementById('attachmentsMsg');

  if (!menuAddNota) console.warn('menuAddNota element not found');
  if (!uploadModal) console.warn('uploadModal element not found');

  menuAddNota.addEventListener('click', (ev) => {
    ev.preventDefault();
    hideMenu();
    if (!currentRowId) {
      console.warn('menuAddNota clicked but currentRowId is not set');
      return;
    }
    // set the id and reset UI
    const uploadIdEl = document.getElementById('upload-id');
    if (uploadIdEl) uploadIdEl.value = currentRowId;
    if (uploadFile) uploadFile.value = '';
    if (uploadMsg) uploadMsg.textContent = '';
    // show modal using the same 'show' class the rest of the code uses
    if (uploadModal) {
      uploadModal.classList.add('show');
      uploadModal.setAttribute('aria-hidden','false');
      // move focus into the modal
      const first = uploadModal.querySelector('input,button,select,textarea');
      if (first) first.focus();
    }
    console.log('Opening upload modal for product id', currentRowId);
  });

  // View / manage notas
  if (menuViewNotas) {
    menuViewNotas.addEventListener('click', async (ev) => {
      ev.preventDefault();
      hideMenu();
      if (!currentRowId) return;
      // load attachments for the product
      try {
        attachmentsMsg.textContent = '';
        attachmentsList.innerHTML = '<div>Carregando...</div>';
        if (attachmentsModal) { attachmentsModal.classList.add('show'); attachmentsModal.setAttribute('aria-hidden','false'); }
        const res = await fetch(`/api/produto/${currentRowId}/notas`);
        if (!res.ok) throw new Error('Falha ao obter notas');
        const notas = await res.json();
        if (!Array.isArray(notas) || notas.length === 0) {
          attachmentsList.innerHTML = '<div>Nenhuma nota encontrada para este produto.</div>';
        } else {
          attachmentsList.innerHTML = '';
          notas.forEach(n => {
            const el = document.createElement('div');
            el.className = 'attachment-row';
            el.style = 'display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 0; border-bottom:1px dashed #eee;'
            el.innerHTML = `
              <div style="flex:1">
                <strong>${n.original_name}</strong>
                <div style="font-size:12px;color:#666">${new Date(n.created_at).toLocaleString()} ${n.is_primary ? ' • Principal' : ''}</div>
              </div>
              <div style="display:flex; gap:6px">
                <button class="btn view-attach" data-path="${n.path}">Ver</button>
                <a class="btn" href="/${n.path}" target="_blank" rel="noopener">Baixar</a>
                <button class="btn set-primary" data-id="${n.id}">${n.is_primary ? 'Principal' : 'Marcar'}</button>
                <button class="btn replace-attach" data-id="${n.id}">Substituir</button>
                <button class="btn danger delete-attach" data-id="${n.id}">Excluir</button>
              </div>
            `;
            attachmentsList.appendChild(el);
          });

          // attach handlers
          attachmentsList.querySelectorAll('.view-attach').forEach(btn => btn.addEventListener('click', (e)=>{
            const p = e.currentTarget.dataset.path;
            // open in new window (or you can open a modal viewer)
            window.open('/' + p, '_blank');
          }));

          attachmentsList.querySelectorAll('.set-primary').forEach(btn => btn.addEventListener('click', async (e)=>{
            const notaId = e.currentTarget.dataset.id;
            try {
              const r = await fetch(`/api/produto/${currentRowId}/nota/${notaId}/primary`, { method: 'PATCH'});
              if (!r.ok) throw new Error('Falha ao marcar como principal');
              attachmentsMsg.textContent = 'Marcado como principal.';
              // refresh list
              menuViewNotas.click();
            } catch (err) { attachmentsMsg.textContent = err.message; }
          }));

          attachmentsList.querySelectorAll('.delete-attach').forEach(btn => btn.addEventListener('click', async (e)=>{
            const notaId = e.currentTarget.dataset.id;
            if (!confirm('Deseja remover esta nota?')) return;
            try {
              const r = await fetch(`/api/produto/${currentRowId}/nota/${notaId}`, { method: 'DELETE' });
              if (!r.ok) throw new Error('Falha ao excluir');
              attachmentsMsg.textContent = 'Nota excluída.';
              menuViewNotas.click();
            } catch (err) { attachmentsMsg.textContent = err.message; }
          }));

          attachmentsList.querySelectorAll('.replace-attach').forEach(btn => btn.addEventListener('click', (e)=>{
            const notaId = e.currentTarget.dataset.id;
            // trigger file input and then call PUT
            if (!attachFileInput) return attachmentsMsg.textContent = 'Input de arquivo não encontrado.';
            attachFileInput.onchange = async function () {
              const f = attachFileInput.files[0];
              if (!f) return;
              if (f.type !== 'application/pdf') { attachmentsMsg.textContent = 'Somente PDF.'; return; }
              const fd = new FormData(); fd.append('nota', f);
              try {
                attachmentsMsg.textContent = 'Enviando substituição...';
                const r = await fetch(`/api/produto/${currentRowId}/nota/${notaId}`, { method: 'PUT', body: fd });
                const j = await r.json().catch(()=>({ erro: 'Resposta inválida' }));
                if (!r.ok) { attachmentsMsg.textContent = j.erro || 'Erro'; return; }
                attachmentsMsg.textContent = 'Arquivo substituído.';
                attachFileInput.value = '';
                menuViewNotas.click();
              } catch (err) { attachmentsMsg.textContent = err.message; }
            };
            attachFileInput.click();
          }));
        }
      } catch (err) {
        attachmentsList.innerHTML = '<div>Erro ao carregar anexos: ' + err.message + '</div>';
      }
    });
  }

  const uploadCancelEl = document.getElementById('uploadCancel');
  if (uploadCancelEl) {
    uploadCancelEl.addEventListener('click', (e) => { e.preventDefault(); if (uploadModal) { uploadModal.classList.remove('show'); uploadModal.setAttribute('aria-hidden','true'); } });
  }

  uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('upload-id').value;
    const file = uploadFile.files[0];
    if (!file) { uploadMsg.textContent = 'Selecione um arquivo PDF.'; return; }
    if (file.type !== 'application/pdf') { uploadMsg.textContent = 'Apenas arquivos PDF são permitidos.'; return; }

    const fd = new FormData();
    fd.append('nota', file);

    try {
      uploadMsg.textContent = 'Enviando...';
      const res = await fetch(`/api/produto/${id}/nota`, {
        method: 'POST',
        body: fd
      });
      const data = await res.json().catch(()=>({ erro: 'Resposta inválida' }));
      if (!res.ok) { uploadMsg.textContent = data.erro || 'Erro no envio'; return; }
      uploadMsg.textContent = 'Arquivo enviado com sucesso.';
      setTimeout(()=>{
        if (uploadModal) { uploadModal.classList.remove('show'); uploadModal.setAttribute('aria-hidden','true'); }
        uploadMsg.textContent = '';
      }, 900);
    } catch (err) {
      uploadMsg.textContent = 'Falha: ' + err.message;
    }
  });

  if (attachmentsClose) attachmentsClose.addEventListener('click', (e)=>{ e.preventDefault(); if (attachmentsModal) { attachmentsModal.classList.remove('show'); attachmentsModal.setAttribute('aria-hidden','true'); } attachmentsMsg.textContent=''; });

  function closeModal() {
    if (!editModal) return;
    editModal.classList.remove('show');
    editModal.setAttribute('aria-hidden','true');
    // restore focus to the table
    const tr = document.querySelector(`#tabela tbody tr[data-id="${currentRowId}"]`);
    if (tr) tr.focus();
  }

  function trapFocus(modal) {
    if (!modal) return;
    const focusable = Array.from(modal.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'));
    if (focusable.length === 0) return;
    const firstEl = focusable[0];
    const lastEl = focusable[focusable.length - 1];
    function keyHandler(e) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
        } else {
          if (document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
        }
      }
    }
    modal.addEventListener('keydown', keyHandler);
  }

  // Submit edits (delegated; handler attached after modal load)
  document.addEventListener('submit', async (e) => {
    if (!e.target || e.target.id !== 'editForm') return;
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const payload = {
      codigo: document.getElementById('edit-codigo').value.trim(),
      nome: document.getElementById('edit-nome').value.trim(),
      pn: document.getElementById('edit-pn').value.trim(),
      sn: document.getElementById('edit-sn').value.trim(),
      categoria: document.getElementById('edit-categoria').value.trim(),
      setor: document.getElementById('edit-setor').value.trim(),
      localizacao: document.getElementById('edit-localizacao').value.trim(),
      quantidade: Number(document.getElementById('edit-quantidade').value || 0),
      quantidade_minima: Number(document.getElementById('edit-qty_min').value || 0),
      peso_valor: Number(document.getElementById('edit-peso_valor').value || 0) || null,
      peso_tipo: document.getElementById('edit-peso_tipo') ? document.getElementById('edit-peso_tipo').value.trim() : null
    };

    try {
      const res = await fetch(`/api/produto/${id}`, {
        method: 'PUT',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const err = await res.json().catch(()=>({erro:'Erro desconhecido'}));
        throw new Error(err.erro || 'Falha ao atualizar');
      }
      // update table row in-place if DataTable is initialized
      const tr = document.querySelector(`#tabela tbody tr[data-id="${id}"]`);
      if (tr && window.jQuery && $.fn.dataTable.isDataTable('#tabela') && window.$) {
        // build new row data in the same column order
        const pesoVal = payload.peso_valor == null ? '' : Number(payload.peso_valor).toFixed(2);
        const newData = [id, payload.codigo || '', payload.nome || '', payload.pn || '', payload.sn || '', payload.categoria || '', payload.setor || '', payload.localizacao || '', payload.quantidade ?? 0, payload.quantidade_minima ?? '', pesoVal, payload.peso_tipo || ''];
        const dt = $('#tabela').DataTable();
        dt.row(tr).data(newData).draw(false);
      } else {
        // fallback: reload data
        await carregar();
      }
      closeModal();
    } catch (err) {
      alert('Erro ao salvar: ' + err.message);
    }
  });
});

function goHome() {
  window.location.href = "/dashboard";
}

// wire up home action and initialize DataTable when document ready
document.addEventListener('DOMContentLoaded', ()=>{
  // attach click for home-icon if present
  document.querySelectorAll('[data-action="home"]').forEach(el => el.addEventListener('click', goHome));
  
  // Attach home icon behavior (no inline onclick)
  function goHome() {
    if (history.length > 1) history.back(); else window.location.href = '/dashboard';
  }

  const homeIcon = document.querySelector('.home-icon');
  if (homeIcon) homeIcon.addEventListener('click', goHome);

  // Handle header-actions home button (new design)
  const headerHomeBtn = document.querySelector('.header-actions button:first-child');
  if (headerHomeBtn) headerHomeBtn.addEventListener('click', goHome);
});

// jQuery part: wait until jQuery is ready
(function waitForJQuery(){
  if (typeof window.jQuery === 'undefined') {
    setTimeout(waitForJQuery, 50);
    return;
  }

  $(document).ready( async function () {
    // Load data first, then initialize DataTable so it picks up rows reliably
    await carregar();

    // If DataTable was already initialized, destroy it first to avoid duplicate init
    if ( $.fn.dataTable.isDataTable('#tabela') ) {
      $('#tabela').DataTable().clear().destroy();
    }

    const dt = $('#tabela').DataTable({
      order: [[0, 'desc']] // Sort by first column (ID) in descending order
    });
    
    // initialize column resizer after DataTable init and watch for column changes
    if (window.__colResize) {
      window.__colResize.watch('#tabela', dt);
      const btn = document.getElementById('resetCols');
      if(btn) btn.addEventListener('click', ()=> window.__colResize.reset('#tabela'));
    }
  });
})();
