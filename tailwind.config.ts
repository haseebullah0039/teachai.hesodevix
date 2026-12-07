import type { Config } from 'tailwindcss';
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { teach: 'rgb(var(--c-teach) / <alpha-value>)', hiso: 'rgb(var(--c-hiso) / <alpha-value>)', ink: 'rgb(var(--c-ink) / <alpha-value>)', panel: 'rgb(var(--c-panel) / <alpha-value>)' },
      },
      fontFamily: { sans: ['var(--font-sans)', 'system-ui', 'sans-serif'] },
      keyframes: { float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        fadeUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'none' } } },
      animation: { float: 'float 6s ease-in-out infinite', fadeUp: 'fadeUp .7s ease both' },
    },
  },
  plugins: [],
} satisfies Config;
