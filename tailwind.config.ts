import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      colors: {
        brand: {
          hot:      '#d94f1e',
          cold:     '#1e7fd9',
          polluted: '#c4962a',
          clean:    '#1ea87a',
          rain:     '#5b6fd9',
          pop:      '#8b3ad9',
          speed:    '#0e8a6e',
          gdp:      '#1a6bbd',
        },
      },
    },
  },
  plugins: [],
}

export default config
