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
          'bg-primary': '#DED9C8',    // Warm Stone Cream
          'bg-surface': '#F5F3EC',    // Crisp Alabaster
          'bg-elevated': '#EBE7DA',   // Soft Oat
          'text-primary': '#102412',  // Deep Forest Pine
          'text-secondary': '#4A5746',// Muted Moss
          'accent-primary': '#586B3B',// Earthy Olive Leaf
          'border-subtle': '#C5C0AC', // Warm Sage Taupe
          'status-success': '#2E6F40',// Delivered / In-Stock
          'status-warning': '#B87333',// Cooking / In Progress
        }
      },
      fontFamily: {
        serif: ['"Fraunces"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'brand': '14px',
        'card': '16px',
        'pill': '9999px',
      },
      boxShadow: {
        'subtle': '0 1px 3px rgba(16, 36, 18, 0.05)',
        'drawer': '-4px 0 24px rgba(16, 36, 18, 0.12)',
      }
    },
  },
  plugins: [],
}
