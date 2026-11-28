/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Indigo block-print palette (2026-11-27): natural indigo ink and haldi (turmeric) on handmade paper.
        // Contrast: ink on paper 13.6:1, muted on paper 6.4:1, white on brand 10.2:1, brand on white 10.6:1,
        // leaf on leaf-soft 5.6:1, clay on clay-soft 6.6:1, ink on marigold 7.9:1.
        ink: '#1E2246',
        muted: '#4F5373',
        paper: '#F6F0E1',
        card: '#FFFCF4',
        white: '#FFFCF4', // cards are warm handmade paper, never pure white
        line: '#D9CFB8',
        brand: { DEFAULT: '#26367A', dark: '#1A2658', soft: '#E4E8F4' },
        // "marigold" = haldi yellow (accents: Listen, highlights). Text on it is ink, never white.
        marigold: { DEFAULT: '#E3A42B', soft: '#FAEDCC' },
        // "Needs practice / try again": madder red, calm and printed-looking (never alarm red).
        clay: { DEFAULT: '#9A3A4F', soft: '#F5E2E4' },
        leaf: { DEFAULT: '#3B6A31', soft: '#E4EEDB' },
        disabled: { DEFAULT: '#E3DCCB', ink: '#6E6A5C' },
      },
      fontFamily: {
        sans: ['"Noto Sans"', '"Noto Sans Devanagari"', '"Noto Sans Telugu"', '"Noto Sans Bengali"', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
        // Baloo: a rounded, friendly display face drawn for Indian scripts (one family per script).
        display: ['"Baloo 2"', '"Baloo Tammudu 2"', '"Baloo Da 2"', '"Baloo Thambi 2"', '"Noto Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
