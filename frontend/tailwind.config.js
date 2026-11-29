/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#081530', 900: '#0B1E3F', 800: '#12294F', 700: '#1B3866' },
        hcl: { blue: '#0A63C9', dark: '#084FA3', soft: '#E8F1FC' },
        accent: { DEFAULT: '#F58220', soft: '#FFF1E3' },
        ink: '#14213D',
        paper: '#F6F8FB',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
