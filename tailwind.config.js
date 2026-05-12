/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx}'],
  safelist: [
    'xl:w-[35%]',
    'xl:max-w-[65%]',
    'xl:flex-row',
    'xl:sticky',
    'xl:top-4',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
