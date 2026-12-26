/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          'bg-primary': 'rgb(var(--bg-primary-rgb) / <alpha-value>)',
          'bg-surface': 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
          'bg-elevated': 'rgb(var(--bg-elevated-rgb) / <alpha-value>)',
          'text-primary': 'rgb(var(--text-primary-rgb) / <alpha-value>)',
          'text-secondary': 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
          'accent-primary': 'rgb(var(--accent-primary-rgb) / <alpha-value>)',
          'border-subtle': 'rgb(var(--border-subtle-rgb) / <alpha-value>)',
          'status-success': 'rgb(var(--status-success-rgb) / <alpha-value>)',
          'status-warning': 'rgb(var(--status-warning-rgb) / <alpha-value>)',
        }
      },
      fontFamily: {
        serif: ['"Fraunces"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        editorial: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      borderRadius: {
        'brand': '14px',
        'card': '16px',
        'pill': '9999px',
      },
      boxShadow: {
        'subtle': 'var(--shadow-subtle)',
        'drawer': 'var(--shadow-drawer)',
      }
    },
  },
  plugins: [],
}
