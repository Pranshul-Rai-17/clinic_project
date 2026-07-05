/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        clinic: {
          navy: '#0B3556',      // primary — deep medical blue, headings, nav
          blue: '#146A9C',      // secondary — clinical blue, links/icons
          sky: '#4FA9D6',       // tertiary — lighter accent, hovers/gradients
          teal: '#1E8A82',      // signature accent — used sparingly (CTA highlight, cross mark)
          fog: '#F4F7F9',       // light gray section background
          mist: '#E7EEF2',      // borders / dividers / card backgrounds
          ink: '#132B3B',       // body text on light backgrounds
          gold: '#B58A3E',      // rare premium accent — credentials/awards only
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        body: ['"Inter"', 'sans-serif'],
        label: ['"Inter"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 24px -6px rgba(11, 53, 86, 0.12)',
        floating: '0 20px 60px -15px rgba(11, 53, 86, 0.28)',
      },
      borderRadius: {
        clinic: '1.25rem',
      },
      backgroundImage: {
        'clinic-gradient': 'linear-gradient(135deg, #0B3556 0%, #146A9C 60%, #1E8A82 100%)',
      },
      keyframes: {
        pulseSlow: {
          '0%, 100%': { opacity: 0.35, transform: 'scale(1)' },
          '50%': { opacity: 0.6, transform: 'scale(1.05)' },
        },
      },
      animation: {
        pulseSlow: 'pulseSlow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
