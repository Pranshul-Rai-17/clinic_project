/** @type {import('tailwindcss').Config} */

// The values are in src/index.css, so the admin area can keep its own.
const colour = (name) => `rgb(var(--${name}) / <alpha-value>)`
const indigo = colour('indigo')
const madder = colour('madder')
const ink = '#1C2238'
const line = colour('line')

export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink,                  // text
        muted: '#525A6E',     // secondary text
        indigo,               // deep navy: main buttons, headings, footer
        madder,               // muted burgundy, a rare accent: today, current page, focus. Never for errors
        ivory: colour('ivory'), // the page
        stone: colour('stone'), // alternate sections
        sage: colour('sage'), // small highlights only
        line,                 // dividers
        field: '#7C8291',     // form borders

        // Old names, for pages not yet redesigned. Remove once nothing uses them.
        clinic: {
          navy: indigo,
          blue: '#3A467F',
          sky: line,
          teal: madder,
          fog: colour('fog'),
          mist: line,
          ink,
        },
      },
      fontFamily: {
        display: ['"Martel"', 'Georgia', 'serif'],
        body: ['"Mukta"', 'sans-serif'],
        label: ['"Mukta"', 'sans-serif'],
      },
      boxShadow: {
        card: 'none',
        floating: '0 16px 40px -12px rgba(28, 34, 56, 0.3)',
      },
      borderRadius: {
        clinic: '4px',
      },
      backgroundImage: {
        'clinic-gradient': 'linear-gradient(rgb(var(--indigo)), rgb(var(--indigo)))',
      },
    },
  },
  plugins: [],
}
