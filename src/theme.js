// Sets the color theme before the page is drawn, so a light page never flashes dark. A classic
// script, because modules run too late for that, and a file, because inline scripts are blocked.
(() => {
  let theme = 'dark';
  try { theme = JSON.parse(localStorage.getItem('prefs'))?.theme ?? 'dark'; } catch { /* damaged: keep dark */ }
  const system = matchMedia('(prefers-color-scheme: light)');
  const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? (system.matches ? 'light' : 'dark') : theme === 'light' ? 'light' : 'dark'; };
  apply();
  // Charts read their colors once, so a change of the system's theme reloads the page.
  if (theme === 'system') system.addEventListener('change', () => location.reload());
})();
