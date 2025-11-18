document.addEventListener('DOMContentLoaded', function() {
  if (typeof $ === 'undefined') {
    console.error('jQuery is required for historico.js');
    return;
  }

  async function carregar() {
    try {
      const res = await fetch('/api/historico');
      if (!res.ok) throw new Error('Falha ao carregar histórico');
      const dados = await res.json();
      const tbody = document.querySelector('#tabela tbody');
      tbody.innerHTML = '';

      dados.forEach(r => {
        const tr = document.createElement('tr');
        const pesoVal = (r.peso_valor == null) ? '' : Number(r.peso_valor).toFixed(2);
        tr.innerHTML = `<td>${r.tipo}</td>
                        <td>${r.id}</td>
                        <td>${r.nome}</td>
                        <td>${r.pn || ''}</td>
                        <td>${r.sn || ''}</td>
                        <td>${r.categoria || ''}</td>
                        <td>${r.setor || ''}</td>
                        <td>${pesoVal}</td>
                        <td>${r.peso_tipo || ''}</td>
                        <td>${r.quantidade}</td>
                        <td>${r.quantidade_minima || ''}</td>
                        <td>${r.data ? new Date(r.data).toLocaleString() : ''}</td>`;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error('Erro ao carregar histórico:', err);
    }
  }

  function initDataTable() {
    if ($.fn.dataTable.isDataTable('#tabela')) {
      $('#tabela').DataTable().clear().destroy();
    }

    const dt = $('#tabela').DataTable({
      columnDefs: [
        {
          targets: 11, // coluna Data
          type: 'datetime',
          render: function(data, type, row) {
            if (type === 'sort' || type === 'filter') {
              return data; // retorna como string para sorting
            }
            return data;
          }
        }
      ],
      order: [[11, 'desc']] // Ordena pela coluna de Data (índice 11) em ordem decrescente
    });

    if (window.__colResize) {
      try {
        window.__colResize.watch('#tabela', dt);
        const btn = document.getElementById('resetCols');
        if (btn) btn.addEventListener('click', () => window.__colResize.reset('#tabela'));
      } catch (e) {
        console.warn('colResize init failed', e);
      }
    }
  }

  // expose for other windows
  window.carregarHistorico = carregar;

  function goHome(){ if (history.length>1) history.back(); else window.location.href = '/'; }
  
  // Handle header-actions home button (new design)
  const headerHomeBtn = document.querySelector('.header-actions button:first-child');
  if (headerHomeBtn) headerHomeBtn.addEventListener('click', goHome);
  
  // Handle legacy home-icon if it exists
  const homeIcon = document.querySelector('.home-icon');
  if (homeIcon) homeIcon.addEventListener('click', goHome);

  (async function(){
    await carregar();
    initDataTable();
  })();
});
