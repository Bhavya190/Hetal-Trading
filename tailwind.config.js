/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f8fa',
          100: '#e1e8ed',
          500: '#0d6efd',
          600: '#0b5ed7',
          700: '#0a58ca',
        },
      },
    },
  },
  plugins: [],
}
