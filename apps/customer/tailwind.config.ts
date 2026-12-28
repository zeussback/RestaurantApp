import type { Config } from 'tailwindcss';
import cesmePreset from '@cesme/ui/tailwind-preset';

const config: Config = {
  presets: [cesmePreset],
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
};

export default config;
