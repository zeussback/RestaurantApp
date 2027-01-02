/**
 * WCAG 2.1 contrast ratio utilities for validating tenant brand accent colors against white text.
 * docs/DESIGN.md requires at least 4.5:1 contrast with #FFFFFF for brand_accent_hex.
 */

export const DEFAULT_ACCENT_HEX = '#0F4C81';

function parseHexChannel(hex: string, offset: number): number {
  return parseInt(hex.slice(offset, offset + 2), 16) / 255;
}

function linearizeChannel(channel: number): number {
  return channel <= 0.03928
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const clean = hex.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) {
    throw new Error(`Geçersiz hex renk kodu: "${hex}"`);
  }
  const r = linearizeChannel(parseHexChannel(clean, 1));
  const g = linearizeChannel(parseHexChannel(clean, 3));
  const b = linearizeChannel(parseHexChannel(clean, 5));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function hasAccessibleWhiteTextContrast(hex: string, minRatio = 4.5): boolean {
  try {
    return getContrastRatio(hex, '#FFFFFF') >= minRatio;
  } catch {
    return false;
  }
}

export function resolveSafeBrandAccent(hex?: string | null): string {
  if (hex && hasAccessibleWhiteTextContrast(hex, 4.5)) {
    return hex.toUpperCase();
  }
  return DEFAULT_ACCENT_HEX;
}
