/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  corePlugins: { preflight: false },
  theme: { extend: { colors: { canvas: 'var(--bg)', surface: 'var(--surface)', ink: 'var(--text)' } } },
  plugins: []
};
