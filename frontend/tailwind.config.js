/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        surface: '#faf9f6',
        'surface-dim': '#dbdad7',
        'surface-bright': '#faf9f6',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f4f3f0',
        'surface-container': '#efeeeb',
        'surface-container-high': '#e9e8e5',
        'surface-container-highest': '#e3e2df',
        'on-surface': '#1a1c1a',
        'on-surface-variant': '#44474e',
        'inverse-surface': '#2f312f',
        'inverse-on-surface': '#f2f1ee',
        outline: '#74777f',
        'outline-variant': '#c4c6cf',
        'surface-tint': '#485f83',
        primary: '#00142f',
        'on-primary': '#ffffff',
        'primary-container': '#0f294a',
        'on-primary-container': '#7a91b7',
        'inverse-primary': '#b0c8f1',
        secondary: '#505f78',
        'on-secondary': '#ffffff',
        'secondary-container': '#d1e0fe',
        'on-secondary-container': '#55637d',
        tertiary: '#1d1300',
        'on-tertiary': '#ffffff',
        'tertiary-container': '#372600',
        'on-tertiary-container': '#b28a33',
        error: '#ba1a1a',
        'on-error': '#ffffff',
        'error-container': '#ffdad6',
        'on-error-container': '#93000a',
        'primary-fixed': '#d5e3ff',
        'primary-fixed-dim': '#b0c8f1',
        'on-primary-fixed': '#001b3b',
        'on-primary-fixed-variant': '#30476a',
        'secondary-fixed': '#d5e3ff',
        'secondary-fixed-dim': '#b8c7e4',
        'on-secondary-fixed': '#0c1c32',
        'on-secondary-fixed-variant': '#39475f',
        'tertiary-fixed': '#ffdea3',
        'tertiary-fixed-dim': '#eec063',
        'on-tertiary-fixed': '#261900',
        'on-tertiary-fixed-variant': '#5c4200',
        background: '#faf9f6',
        'on-background': '#1a1c1a',
        'surface-variant': '#e3e2df',
        // Opulent Culinary Gold & Slate Accents
        gold: {
          light: '#ffdea3',
          DEFAULT: '#eec063',
          dark: '#b28a33',
          accent: '#e5b85c',
          soft: '#fbf3e0',
        },
        navy: {
          light: '#1b3a63',
          DEFAULT: '#0f294a',
          dark: '#00142f',
          deep: '#09192f',
        },
        slate: {
          muted: '#64748b',
          border: '#e2e8f0',
        },
        // Operational Status Tokens
        status: {
          available: '#2E7D32',
          'available-bg': '#E8F5E9',
          full: '#C62828',
          'full-bg': '#FFEBEE',
          pending: '#E65100',
          'pending-bg': '#FFF3E0',
          closed: '#616161',
          'closed-bg': '#EEEEEE',
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '0.125rem', // 2px
        DEFAULT: '0.25rem', // 4px
        md: '0.375rem', // 6px
        lg: '0.5rem', // 8px
        xl: '0.75rem', // 12px
        '2xl': '1rem', // 16px
        full: '9999px',
      },
      spacing: {
        'space-xs': '0.25rem',
        'space-sm': '0.5rem',
        'space-md': '1rem',
        'space-lg': '1.5rem',
        'space-xl': '2.5rem',
        'space-xxl': '4rem',
        gutter: '1.5rem',
        'gutter-mobile': '1rem',
        margin: '4rem',
        'margin-tablet': '2rem',
        'margin-mobile': '1.25rem',
      }
    },
  },
  plugins: [],
}
