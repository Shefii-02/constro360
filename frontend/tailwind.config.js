/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: 'var(--navy)', deep: 'var(--navy-deep)' },
        steel: { DEFAULT: 'var(--steel)', light: 'var(--steel-light)' },
        paper: { DEFAULT: 'var(--paper)', card: 'var(--paper-card)' },
        line: 'var(--line)',
        amber: { DEFAULT: 'var(--amber)', dark: 'var(--amber-dark)', bg: 'var(--amber-bg)' },
        green: { DEFAULT: 'var(--green)', bg: 'var(--green-bg)' },
        rust: { DEFAULT: 'var(--rust)', bg: 'var(--rust-bg)' },
        ink: 'var(--ink)',
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
