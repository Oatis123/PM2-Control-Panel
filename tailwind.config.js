/** @type {import('tailwindcss').Config} */
// oatis-style v4.0 tokens live in src/styles/oatis-base.css.
// Preflight is disabled so oatis-base.css owns all base element & control styles.
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,html}'],
  corePlugins: {
    preflight: false
  },
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        raised: 'var(--raised)',
        key: 'var(--key)',
        oled: 'var(--oled)',
        line: 'var(--line)',
        'control-line': 'var(--control-line)',
        text: 'var(--text)',
        muted: 'var(--muted)',
        dim: 'var(--dim)',
        glacier: 'var(--glacier)',
        coral: 'var(--coral)',
        'coral-fill': 'var(--coral-fill)',
        danger: 'var(--danger)',
        'danger-fill': 'var(--danger-fill)',
        ok: 'var(--ok)',
        ochre: 'var(--ochre)',
        'on-accent': 'var(--on-accent)',
        'on-danger': 'var(--on-danger)'
      },
      fontFamily: {
        sans: ['Golos Text', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        px: ['Silkscreen', 'Pixelify Sans', 'monospace']
      },
      borderRadius: {
        sm: 'var(--r-sm)',
        md: 'var(--r-md)',
        lg: 'var(--r-lg)'
      }
    }
  },
  plugins: []
}
