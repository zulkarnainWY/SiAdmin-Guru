import type { Config } from 'tailwindcss';

// Token desain disalin dari Stitch (referensi_ui_*).
const inter = ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'];
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'surface-container': '#edeef0', 'error-container': '#ffdad6', 'surface-container-highest': '#e1e2e4',
        'primary-container': '#166534', 'on-background': '#191c1e', 'inverse-surface': '#2e3132', 'on-surface': '#191c1e',
        'tertiary-container': '#006544', 'on-primary': '#ffffff', 'tertiary-fixed-dim': '#4edea3', 'on-tertiary': '#ffffff',
        'surface-dim': '#d9dadc', error: '#ba1a1a', 'tertiary-fixed': '#6ffbbe', 'primary-fixed-dim': '#8bd79b',
        'on-secondary-fixed-variant': '#314d3e', 'on-primary-fixed-variant': '#005226', 'on-secondary-container': '#4e6b5a',
        secondary: '#486554', 'on-surface-variant': '#404940', 'on-tertiary-container': '#58e7ab', 'surface-tint': '#1f6c3a',
        'surface-container-high': '#e7e8ea', 'on-secondary': '#ffffff', 'surface-bright': '#f8f9fb', 'surface-variant': '#e1e2e4',
        'primary-fixed': '#a6f4b5', tertiary: '#004b31', 'surface-container-lowest': '#ffffff', 'on-secondary-fixed': '#042014',
        'outline-variant': '#bfc9bd', 'secondary-fixed': '#caead6', 'on-error-container': '#93000a', 'surface-container-low': '#f3f4f6',
        'on-tertiary-fixed-variant': '#005236', outline: '#707a6f', 'secondary-fixed-dim': '#afceba', 'on-error': '#ffffff',
        primary: '#004c22', 'inverse-primary': '#8bd79b', 'inverse-on-surface': '#f0f1f3', 'secondary-container': '#caead6',
        surface: '#f8f9fb', 'on-primary-fixed': '#00210b', 'on-primary-container': '#93e0a2', background: '#f8f9fb',
        // status presensi (PRD 8.4)
        'st-h': '#15803D', 'st-s': '#0369A1', 'st-i': '#B45309', 'st-a': '#B91C1C',
      },
      borderRadius: { DEFAULT: '0.25rem', lg: '0.5rem', xl: '0.75rem', full: '9999px' },
      spacing: { gutter: '1.25rem', 'space-xl': '2rem', margin: '2rem', 'space-md': '1rem', 'space-lg': '1.5rem', 'space-xs': '0.25rem', 'space-sm': '0.5rem' },
      fontFamily: { sans: inter },
      fontSize: {
        'body-lg': ['16px', { lineHeight: '24px', fontWeight: '400' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.01em', fontWeight: '500' }],
        'headline-md': ['24px', { lineHeight: '32px', letterSpacing: '-0.015em', fontWeight: '600' }],
        'body-sm': ['12px', { lineHeight: '18px', letterSpacing: '0.01em', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', fontWeight: '500' }],
        'headline-sm': ['18px', { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'headline-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'title-md': ['16px', { lineHeight: '24px', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.02em', fontWeight: '500' }],
        'headline-lg-mobile': ['28px', { lineHeight: '36px', letterSpacing: '-0.02em', fontWeight: '600' }],
      },
      boxShadow: {
        bento: '0 4px 24px -4px rgba(17,24,39,0.04), 0 1px 2px 0 rgba(17,24,39,0.02)',
        card: '0 20px 50px -12px rgba(15,23,42,0.08), 0 4px 16px -4px rgba(15,23,42,0.03)',
      },
    },
  },
  plugins: [],
};
export default config;
