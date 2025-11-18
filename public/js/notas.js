async function loadNotas() {
  const res = await fetch('/api/notas');
  if (!res.ok) {
    console.error('Falha ao obter notas', res.statusText);
    return [];
  }
  return await res.json();
}

function buildRow(n) {
  const tr = document.createElement('tr');
  tr.dataset.id = n.nota_id;
  const fileLink = n.path ? `/${n.path}` : '#';
  tr.innerHTML = `
    <td>${n.nota_id}</td>
    <td><a href="${fileLink}" target="_blank" rel="noopener">${n.original_name}</a></td>
    <td>${n.produto_id ?? ''}</td>
    <td>${n.produto_nome ?? ''}</td>
    <td>${n.produto_codigo ?? ''}</td>
    <td>${n.is_primary ? 'Sim' : ''}</td>
    <td>${n.created_at ? new Date(n.created_at).toLocaleString() : ''}</td>
    <td class="cell-action">
      <button class="btn action-toggle" aria-haspopup="true" aria-expanded="false">Ações ▾</button>
      <div class="action-menu" role="menu" aria-hidden="true">
        <button class="menu-item view" data-path="${n.path}">Ver</button>
        <a class="menu-item" href="/${n.path}" target="_blank" rel="noopener">Baixar</a>
        <button class="menu-item set-primary" data-id="${n.nota_id}">${n.is_primary ? 'Principal' : 'Marcar'}</button>
        <button class="menu-item danger delete" data-id="${n.nota_id}">Excluir</button>
      </div>
    </td>
  `;
  return tr;
}

async function renderNotas() {
  const tbody = document.querySelector('#notasTable tbody');
  tbody.innerHTML = '<tr><td colspan="8">Carregando...</td></tr>';
  const notas = await loadNotas();
  tbody.innerHTML = '';
  if (!Array.isArray(notas) || notas.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8">Nenhuma nota encontrada</td></tr>';
    return;
  }
  notas.forEach(n => tbody.appendChild(buildRow(n)));

  // Action menu toggle handling (delegated)
  tbody.querySelectorAll('.cell-action').forEach(cell => {
    const toggle = cell.querySelector('.action-toggle');
    const menu = cell.querySelector('.action-menu');
    if (!toggle || !menu) return;
    toggle.addEventListener('click', (e) => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      // close any other open menus
      document.querySelectorAll('.action-menu.show').forEach(m => { if (m !== menu) { m.classList.remove('show'); m.setAttribute('aria-hidden','true'); const t = m.parentElement.querySelector('.action-toggle'); if (t) t.setAttribute('aria-expanded','false'); }});
      if (expanded) {
        menu.classList.remove('show'); menu.setAttribute('aria-hidden','true'); toggle.setAttribute('aria-expanded','false');
      } else {
        menu.classList.add('show'); menu.setAttribute('aria-hidden','false'); toggle.setAttribute('aria-expanded','true');
      }
      e.stopPropagation();
    });

      // View (open PDF.js canvas modal)
      const viewBtn = cell.querySelector('.menu-item.view');
      if (viewBtn) viewBtn.addEventListener('click', (e) => {
        const p = e.currentTarget.dataset.path;
        if (!p) return window.open('/', '_blank');
        openPdf('/' + p);
      });

    // Set primary
    const setBtn = cell.querySelector('.menu-item.set-primary');
    if (setBtn) setBtn.addEventListener('click', async (e) => {
      const notaId = e.currentTarget.dataset.id;
      const tr = e.currentTarget.closest('tr');
      const produtoId = tr.children[2].textContent || '';
      try {
        const r = await fetch(`/api/produto/${produtoId}/nota/${notaId}/primary`, { method: 'PATCH' });
        if (!r.ok) throw new Error('Falha ao marcar como principal');
        await renderNotas();
      } catch (err) { alert('Erro: ' + err.message); }
    });

    // Delete
    const delBtn = cell.querySelector('.menu-item.delete');
    if (delBtn) delBtn.addEventListener('click', async (e) => {
      const notaId = e.currentTarget.dataset.id;
      const tr = e.currentTarget.closest('tr');
      const produtoId = tr.children[2].textContent || '';
      if (!confirm('Deseja excluir esta nota?')) return;
      try {
        const r = await fetch(`/api/produto/${produtoId}/nota/${notaId}`, { method: 'DELETE' });
        if (!r.ok) throw new Error('Falha ao excluir');
        await renderNotas();
      } catch (err) { alert('Erro: ' + err.message); }
    });
  });

  // clicking outside closes any open action menus
  document.addEventListener('click', () => {
    document.querySelectorAll('.action-menu.show').forEach(m => { m.classList.remove('show'); m.setAttribute('aria-hidden','true'); const t = m.parentElement.querySelector('.action-toggle'); if (t) t.setAttribute('aria-expanded','false'); });
  });

  // PDF viewer modal close wiring
  const pdfModal = document.getElementById('pdfViewerModal');
  const pdfClose = document.getElementById('pdfClose');
  if (pdfClose) pdfClose.addEventListener('click', (e)=>{ e.preventDefault(); closePdfViewer(); });
  if (pdfModal) pdfModal.addEventListener('click', (ev)=>{ if (ev.target === pdfModal) { closePdfViewer(); } });
  document.addEventListener('keydown', (ev)=>{
    if (ev.key === 'Escape') { if (pdfModal && pdfModal.classList.contains('show')) { closePdfViewer(); } }
  });
}

// initialize DataTable after render
// --- PDF viewer helpers ---
// Simple iframe-based PDF viewer (no external dependencies)

let _pdfDoc = null;
let _pdfPageNum = 1;
let _pdfScale = 1.0;
let _pdfRotate = 0;
let canvas = null;
let ctx = null;

// Lazy initialization of canvas (called when needed)
function initCanvas() {
  if (!canvas) {
    canvas = document.getElementById('pdfCanvas');
    ctx = canvas ? canvas.getContext('2d') : null;
  }
  return canvas;
}

async function openPdf(url) {
  const iframe = document.getElementById('pdfViewerIframe');
  if (!iframe) { window.open(url, '_blank'); return; }
  try {
    const modal = document.getElementById('pdfViewerModal');
    modal.classList.add('show'); modal.setAttribute('aria-hidden','false');
    iframe.src = url;
    // focus close button
    const closeBtn = modal.querySelector('#pdfClose'); if (closeBtn) closeBtn.focus();
  } catch (err) {
    console.error('Erro ao abrir PDF', err);
    window.open(url, '_blank');
  }
}

function closePdfViewer(){
  const modal = document.getElementById('pdfViewerModal');
  if (modal) { modal.classList.remove('show'); modal.setAttribute('aria-hidden','true'); }
  const iframe = document.getElementById('pdfViewerIframe');
  if (iframe) { iframe.src = ''; }
  _pdfDoc = null; _pdfPageNum = 1; _pdfScale = 1.0; _pdfRotate = 0;
}

async function renderPdfPage(){
  // Not needed for iframe-based viewer
}

function pdfNextPage(){ 
  // Not needed for iframe-based viewer
}
function pdfPrevPage(){ 
  // Not needed for iframe-based viewer
}
function pdfZoomIn(){ 
  // Not needed for iframe-based viewer
}
function pdfZoomOut(){ 
  // Not needed for iframe-based viewer
}
function pdfRotateLeft(){ 
  // Not needed for iframe-based viewer
}
function pdfRotateRight(){ 
  // Not needed for iframe-based viewer
}
function pdfFit(){ 
  // Not needed for iframe-based viewer
}

// wire viewer controls (if present)
document.addEventListener('DOMContentLoaded', ()=>{
  const bClose = document.getElementById('pdfClose');
  if (bClose) bClose.addEventListener('click', ()=> closePdfViewer());
});

// initialize table after render
(async function(){
  await renderNotas();
  if (typeof window.jQuery !== 'undefined' && $.fn.dataTable) {
    if ($.fn.dataTable.isDataTable('#notasTable')) { $('#notasTable').DataTable().clear().destroy(); }
    $('#notasTable').DataTable({ order: [[0,'desc']] });
  }
})();
