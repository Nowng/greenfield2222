/**
 * Neon palette — the single source of truth for game colors.
 * Future-tech / neon-glow / high-contrast: green (geye), red (redeye),
 * violet (elite/boss), amber (pickups/warning), cyan (shield/laser).
 */
export const PALETTE = {
  bg: 0x05060a,
  geye: 0x39ff88, // ally green
  geyeDim: 0x1a8f4d,
  redeye: 0xff3355, // enemy red
  redeyeDim: 0x8f1a2f,
  violet: 0xb44dff, // elite / boss
  violetDim: 0x5a1a8f,
  amber: 0xffcc33, // pickups / combo / warning
  cyan: 0x33ddff, // shield / laser accents
  blue: 0x3366ff,
  white: 0xffffff,
  nebulaA: 0x2a1a4a,
  nebulaB: 0x0a2a3a,
} as const;

/** #rrggbb string for canvas 2D drawing. */
export function hex(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

/** CSS rgba() string from a palette number + alpha. */
export function rgba(c: number, a: number): string {
  const r = (c >> 16) & 0xff;
  const g = (c >> 8) & 0xff;
  const b = c & 0xff;
  return `rgba(${r},${g},${b},${a})`;
}