document.addEventListener('DOMContentLoaded', async function(){
  // Check user role immediately
  try {
    const res = await fetch('/api/user/role');
    const data = await res.json();
    if (data.role) {
      document.body.setAttribute('data-role', data.role);
    }
  } catch (err) {
    console.warn('Failed to fetch user role', err);
  }

  const formEl = document.getElementById('form');
  const msgEl = document.getElementById('msg');

  formEl.addEventListener('submit', async e => {
    e.preventDefault();
  const codigo = document.getElementById('codigo').value.trim();
  const nome = document.getElementById('nome').value.trim();
  const pn = document.getElementById('pn').value.trim();
  const sn = document.getElementById('sn').value.trim();
  const categoria = document.getElementById('categoria').value.trim();
  const setor = document.getElementById('setor').value.trim();
  const localizacao = document.getElementById('localizacao').value.trim();
  const quantidade = Number(document.getElementById('quantidade').value || 0);
  const qtyMin = Number(document.getElementById('qty_min').value || 0);

    try {
      const peso_valor = Number(document.getElementById('peso_valor').value || 0) || null;
      const peso_tipo = document.getElementById('peso_tipo').value.trim() || null;

      const res = await fetch('/api/cadastrar', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ codigo, nome, pn, sn, categoria, setor, localizacao, quantidade, peso_valor, peso_tipo, qtyMin })
      });

      let data = {};
      try { data = await res.json(); } catch (err) { /* non-json response */ }
      msgEl.textContent = data.mensagem || data.erro || (res.ok ? 'Operação concluída.' : 'Erro desconhecido');

      // If server returned an id and a file was selected, upload it and link to the created product
      const fileInput = document.getElementById('nf_arquivo');
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (data && data.id && file) {
        try {
          const fd = new FormData();
          fd.append('nota', file);
          // show temporary message
          msgEl.textContent = 'Enviando anexo...';
          const up = await fetch(`/api/produto/${data.id}/nota`, { method: 'POST', body: fd });
          const upJson = await up.json().catch(()=>({ erro: 'Resposta inválida' }));
          if (!up.ok) {
            msgEl.textContent = upJson.erro || 'Falha ao enviar anexo.';
          } else {
            msgEl.textContent = (upJson.mensagem || 'Anexo enviado com sucesso.') + ' ' + (data.mensagem || '');
          }
        } catch (err) {
          msgEl.textContent = 'Erro ao enviar anexo: ' + err.message;
        }
      }
    } catch (err) {
      msgEl.textContent = 'Falha na requisição: ' + err.message;
    }

    formEl.reset();

    if (window.opener && typeof window.opener.carregarHistorico === 'function') {
      window.opener.carregarHistorico();
    }
  });

  function goHome(){ if (history.length>1) history.back(); else window.location.href = '/'; }
  
  // Handle header-actions home button (new design)
  const headerHomeBtn = document.querySelector('.header-actions button:first-child');
  if (headerHomeBtn) headerHomeBtn.addEventListener('click', goHome);
  
  // Handle legacy btn-home if it exists
  const legacyHomeBtn = document.getElementById('btn-home');
  if (legacyHomeBtn) legacyHomeBtn.addEventListener('click', goHome);
  
  // Handle legacy btn-config if it exists
  const legacyConfigBtn = document.getElementById('btn-config');
  if (legacyConfigBtn) legacyConfigBtn.addEventListener('click', ()=> { alert('Abrir configurações (implementação pendente).'); });
});
