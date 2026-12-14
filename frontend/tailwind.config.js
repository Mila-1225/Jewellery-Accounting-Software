/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fef9ec',
          100: '#fcefc5',
          200: '#f9de87',
          300: '#f5c94a',
          400: '#f0b420',
          500: '#e09807',
          600: '#c47303',
          700: '#9e5206',
          800: '#82400c',
          900: '#6e340d',
          950: '#401a03',
        },
        surface: {
          50: '#f8f9fc',
          100: '#f1f3f8',
          200: '#e5e8f0',
          300: '#d1d6e3',
          400: '#b4bcd1',
          500: '#97a2be',
          600: '#7f89a8',
          700: '#6b7391',
          800: '#596078',
          900: '#4b5164',
          950: '#2e3240',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
        'card': '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 2px 4px -1px rgb(0 0 0 / 0.04)',
        'elevated': '0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
      },
    },
  },
  plugins: [],
}
