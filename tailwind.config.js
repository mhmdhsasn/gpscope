/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        canvas: 'var(--bg)',
        surface: 'var(--surface)',
        subtle: 'var(--surface)',
        line: 'var(--line)',
        hairline: 'var(--line)',
        ink: {
          DEFAULT: 'var(--ink)',
          muted: 'var(--muted)',
        },
        teal: {
          DEFAULT: 'var(--teal)',
          deep: 'var(--teal-deep)',
          tint: 'var(--teal-tint)',
        },
        olive: {
          DEFAULT: 'var(--teal)',
          tint: 'var(--teal-tint)',
          border: 'var(--teal)',
          contrast: '#FFFFFF',
        },
        red: {
          DEFAULT: 'var(--red)',
          tint: 'var(--red-tint)',
          ink: 'var(--red-ink)',
        },
        crimson: {
          DEFAULT: 'var(--red-ink)',
          tint: 'var(--red-tint)',
          border: 'var(--red)',
        },
        amber: {
          DEFAULT: 'var(--amber)',
          tint: 'var(--amber-tint)',
          ink: 'var(--amber-ink)',
        },
      },
      fontFamily: {
        display: ['var(--display-font)'],
        sans: ['var(--ui-font)'],
        hand: ['var(--hand-font)'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.04)',
      },
    },
  },
  plugins: [],
};
