import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          gold: '#c68a00',
          goldHover: '#a87400',
          goldSoft: '#fef9ec',
          goldBorder: '#fde68a',
          navy: '#0F2C59',
          sidebar: '#141416'
        }
      }
    }
  },
  plugins: []
};

export default config;
