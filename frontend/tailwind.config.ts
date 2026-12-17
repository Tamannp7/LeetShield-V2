import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#090b14',
        surface: '#111424',
        border: '#1f243d',
        primary: '#7c3aed',
        indigoAccent: '#6366f1',
      },
    },
  },
  plugins: [],
} satisfies Config;
