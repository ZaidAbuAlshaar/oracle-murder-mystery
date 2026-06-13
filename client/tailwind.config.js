/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        oracle: {
          bg: '#07070F',
          surface: '#0F0F1A',
          card: '#14141F',
          accent: '#00F57A',
          'accent-dim': '#00C060',
          text: '#E8E8F0',
          muted: '#6B6B8A',
          danger: '#FF4444',
          warn: '#FFB800'
        }
      },
      fontFamily: {
        arabic: ['Segoe UI', 'Tahoma', 'Arial', 'sans-serif']
      }
    }
  },
  plugins: []
}
