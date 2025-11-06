import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        dha: {
          primary: '#0B5ED7',
          accent: '#D32F2F',
          dark: '#052C65'
        }
      }
    },
  },
  plugins: [],
}
export default config
