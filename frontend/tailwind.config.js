/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        kinetic: {
          50: '#f0f9f6',
          100: '#d9f0e6',
          500: '#0f8a6b',
          600: '#0c7057',
          700: '#0a5945',
        },
      },
    },
  },
  plugins: [],
};
