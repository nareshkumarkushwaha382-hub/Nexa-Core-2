const THEME_KEY = 'nexa-core-theme';

function applyTheme(theme) {
  const selected = theme === 'light' ? 'light' : 'dark';
  document.body.dataset.theme = selected;
  document.querySelectorAll('[data-theme-option]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.themeOption === selected));
  });
}

const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
applyTheme(savedTheme);

document.querySelectorAll('[data-theme-option]').forEach(button => {
  button.addEventListener('click', () => {
    const theme = button.dataset.themeOption;
    localStorage.setItem(THEME_KEY, theme);
    applyTheme(theme);
  });
});
