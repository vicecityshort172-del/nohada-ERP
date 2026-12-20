/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/context/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif']
      },
      colors: {
        brandSidebar: '#18181b',
        brandActive: '#1e3a5f',
        brandBlue: '#60a5fa',
        brandGold: '#c28b00',
        brandGoldLight: '#e5a93c'
      }
    }
  },
  plugins: []
};
