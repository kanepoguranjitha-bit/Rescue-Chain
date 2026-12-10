/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#06122B',
          900: '#0A1F44',
          800: '#102A56',
          700: '#1B3B73',
        },
      },
    },
  },
  plugins: [],
};
