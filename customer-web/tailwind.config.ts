import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0F2C59',
          gold: '#c68a00',
          goldHover: '#a87400'
        }
      }
    }
  },
  plugins: []
};

export default config;
