/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
          900: '#134E4A'
        },
        sandal: {
          50: '#FFF8F1',
          100: '#FFECD8',
          200: '#FDD7B0',
          300: '#FBB879',
          400: '#F59342',
          500: '#E07A38',
          600: '#C86022',
          700: '#A14819'
        },
        surface: {
          light: '#F6FAF9',
          card: '#FFFFFF',
          dark: '#0B1416',
          darkCard: '#122023'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Tamil"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(13, 148, 136, 0.14)',
        glow: '0 0 20px rgba(16, 185, 129, 0.35)'
      }
    }
  },
  plugins: []
};
