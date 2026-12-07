/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#fff1f2',
          100: '#ffe4e6',
          500: '#ff385c',
          600: '#e31c5f',
          700: '#bd1e59',
        },
      },
      boxShadow: {
        card: '0 2px 16px rgba(0, 0, 0, 0.08)',
        floating: '0 6px 24px rgba(0, 0, 0, 0.12)',
      },
    },
  },
  plugins: [],
};
