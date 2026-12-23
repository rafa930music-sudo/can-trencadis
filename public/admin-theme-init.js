/* Can Trencadis — Anti-flash Light/Dark Theme Initializer for /admin/ (CSP script-src 'self') */
(function () {
  try {
    var saved = localStorage.getItem('ct_admin_theme');
    var theme = saved === 'dark' || saved === 'light'
      ? saved
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-admin-theme', theme);
  } catch (_) {
    document.documentElement.setAttribute('data-admin-theme', 'light');
  }
})();
