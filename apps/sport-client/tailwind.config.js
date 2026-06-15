/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      keyframes: {
        // Keep existing animations if we later remove old CSS.
        spin: {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        heroGlow: {
          '0%': { transform: 'translate3d(0, 0, 0)', opacity: '0.9' },
          '50%': { transform: 'translate3d(0, -10px, 0)', opacity: '1' },
          '100%': { transform: 'translate3d(0, 0, 0)', opacity: '0.9' },
        },
        cardIn: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        rightGlow: {
          '0%': { transform: 'translate3d(0, 0, 0)', opacity: '0.85' },
          '50%': { transform: 'translate3d(0, -10px, 0)', opacity: '1' },
          '100%': { transform: 'translate3d(0, 0, 0)', opacity: '0.85' },
        },
      },
      animation: {
        spin: 'spin 1s linear infinite',
        heroGlow: 'heroGlow 8s ease-in-out infinite',
        cardIn: 'cardIn 420ms ease both',
        rightGlow: 'rightGlow 9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

