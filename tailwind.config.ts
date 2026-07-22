import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-poppins)', 'system-ui', 'sans-serif'] },
      colors: {
        bg: '#0B0F1A',
        surface: '#131A2A',
        surface2: '#1A2338',
        line: '#243049',
        muted: '#7C8AA5',
        accent: '#A78BFA',
        pos: '#34D399',
        neg: '#FB7185',
      },
    },
  },
  plugins: [],
}
export default config
