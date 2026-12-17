// Resolve the theme before the first paint, even when storage is unavailable.
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let themePreference;
try {
  themePreference = localStorage.getItem('hcny-theme');
} catch {
  // Use the system preference in browsers that block storage.
}

function applyTheme() {
  const theme = themePreference || (systemTheme.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  const toggle = document.querySelector('.theme-toggle');
  if (toggle) {
    toggle.setAttribute('aria-pressed', theme === 'dark');
    toggle.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  }
}

applyTheme();
systemTheme.addEventListener('change', applyTheme);
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.theme-toggle');
  toggle.hidden = false;
  applyTheme();
  toggle.addEventListener('click', () => {
    themePreference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    try {
      localStorage.setItem('hcny-theme', themePreference);
    } catch {
      // Keep the selected theme for this page.
    }
  });
});
