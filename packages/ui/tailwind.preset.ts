import type { Config } from 'tailwindcss';

const cesmeTailwindPreset: Partial<Config> = {
  theme: {
    extend: {
      colors: {
        surface: {
          ground: 'var(--surface-ground)',
          card: 'var(--surface-card)',
          subtle: 'var(--surface-subtle)',
        },
        border: {
          hairline: 'var(--border-hairline)',
          strong: 'var(--border-strong)',
        },
        ink: {
          primary: 'var(--ink-primary)',
          secondary: 'var(--ink-secondary)',
          muted: 'var(--ink-muted)',
        },
        accent: {
          aegean: 'var(--accent-aegean)',
          'aegean-hover': 'var(--accent-aegean-hover)',
          'aegean-tint': 'var(--accent-aegean-tint)',
        },
        signal: {
          ok: 'var(--signal-ok)',
          'ok-tint': 'var(--signal-ok-tint)',
          warn: 'var(--signal-warn)',
          'warn-tint': 'var(--signal-warn-tint)',
          block: 'var(--signal-block)',
          'block-tint': 'var(--signal-block-tint)',
        },
        kds: {
          ground: 'var(--kds-ground)',
          surface: 'var(--kds-surface)',
          ink: 'var(--kds-ink)',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        'page-title': ['1.5rem', { lineHeight: '1.25', letterSpacing: '-0.02em', fontWeight: '600' }],
        'section-title': ['1.125rem', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
        body: ['0.9375rem', { lineHeight: '1.5', fontWeight: '400' }],
        label: ['0.875rem', { lineHeight: '1.35', fontWeight: '500' }],
        caption: ['0.8125rem', { lineHeight: '1.4', fontWeight: '400' }],
      },
      borderRadius: {
        control: '6px',
        card: '10px',
        sheet: '14px',
      },
      boxShadow: {
        'level-2': '0 8px 24px rgba(24, 24, 27, 0.08)',
      },
      transitionTimingFunction: {
        operate: 'cubic-bezier(0.2, 0, 0, 1)',
      },
      transitionDuration: {
        operate: '150ms',
      },
    },
  },
};

export default cesmeTailwindPreset;
