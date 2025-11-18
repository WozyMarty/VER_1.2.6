    function showTab(id) {
      // remove active state from tabs
      document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
      // hide only top-level sections (direct children of .panel) so nested .section blocks stay visible
      document.querySelectorAll('.panel > .section').forEach(sec => sec.classList.add('hidden'));

      const tabEl = document.querySelector(`.tab[onclick*="${id}"]`);
      if (tabEl) tabEl.classList.add('active');

      const target = document.getElementById(id);
      if (target) target.classList.remove('hidden');
    }
  
    // goHome used by header home button
    function goHome() {
      window.location.href = '/';
    }

    // Theme toggle (visual only). Persists in localStorage.
    (function themeInit(){
      const stored = localStorage.getItem('site-theme');
      if (stored === 'dark') document.body.setAttribute('data-theme','dark');

      const toggle = document.getElementById('themeToggle');
      const iconImg = document.getElementById('themeIconImg');
      if (!toggle) return;
      const updateIcon = () => {
        const dark = document.body.getAttribute('data-theme') === 'dark';
        toggle.setAttribute('aria-pressed', String(dark));
  // switch image src: night-mode for dark, sunny-day for light (use Imagens/ folder)
  if (iconImg) iconImg.src = dark ? 'Imagens/night-mode.png' : 'Imagens/sunny-day.png';
      };
      updateIcon();

      toggle.addEventListener('click', () => {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        if (isDark) {
          document.body.removeAttribute('data-theme');
          localStorage.removeItem('site-theme');
        } else {
          document.body.setAttribute('data-theme','dark');
          localStorage.setItem('site-theme','dark');
        }
        updateIcon();
      });
    })();

    document.querySelector('.gerar-token').addEventListener('click', function () {
  const nome = document.getElementById('nome').value.trim();
  const email = document.getElementById('email').value.trim();
  const cargo = document.getElementById('cargo').value.trim();
  const nivel = document.getElementById('nivel').value;

  if (!nome || !email || !cargo) {
    alert('Preencha todos os campos antes de criar o usuário.');
    return;
  }

  const tabela = document.querySelector('#permissoes .user-table tbody');
  const novaLinha = document.createElement('tr');

  novaLinha.innerHTML = `
    <td>${nome}</td>
    <td>${email}</td>
    <td>${cargo}</td>
    <td>${nivel.charAt(0).toUpperCase() + nivel.slice(1)}</td>
  `;

  tabela.appendChild(novaLinha);

  // Limpa os campos
  document.getElementById('nome').value = '';
  document.getElementById('email').value = '';
  document.getElementById('cargo').value = '';
  document.getElementById('nivel').value = 'operador';
});

// Handle header-actions home button (new design)
document.addEventListener('DOMContentLoaded', () => {
  const headerHomeBtn = document.querySelector('.header-actions button:first-child');
  if (headerHomeBtn) headerHomeBtn.addEventListener('click', goHome);
});
