/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        alabaster: '#ECECE8',
        gallery: '#F4F3EF',
        obsidian: '#08080A',
        charcoal: '#101014',
        ink: '#111113',
        bone: '#E6E2D8',
        chrome: '#C8C8C2',
      },
      letterSpacing: {
        editorial: '-0.035em',
        micro: '0.18em',
      },
      transitionTimingFunction: {
        silk: 'cubic-bezier(0.22, 1, 0.36, 1)',
        snap: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      boxShadow: {
        gallery: '0 24px 64px -24px rgba(17, 17, 19, 0.16)',
        obsidian: '0 32px 80px -24px rgba(0, 0, 0, 0.65)',
      },
    },
  },
  plugins: [],
};
