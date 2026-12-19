/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/context/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        nhNavy: '#0F2C59',
        nhNavyDeep: '#07152B',
        nhTopbar: '#1D3575',
        nhBlue: '#1D4ED8',
        nhGold: '#E5A93C',
        nhGoldDark: '#D97706',
        nhCream: '#FEF3C7'
      }
    }
  },
  plugins: []
};
