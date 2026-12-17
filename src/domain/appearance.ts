export const PALETTES = {
  ocean: { accent: '#00e5ff', primary: '#096bc8', background: '#05060d' },
  jade: { accent: '#68f4bd', primary: '#087554', background: '#04100e' },
  violet: { accent: '#cfadff', primary: '#7347c0', background: '#100b19' },
  amber: { accent: '#ffca87', primary: '#a45219', background: '#140e0a' },
  silver: { accent: '#e1e8ee', primary: '#586371', background: '#090b0d' },
} as const;

export type Palette = keyof typeof PALETTES;
export interface Appearance {
  palette: Palette;
  opacity: number;
}

export const DEFAULT_APPEARANCE: Appearance = { palette: 'ocean', opacity: 42 };

export function parseAppearance(value: unknown): Appearance {
  if (!value || typeof value !== 'object') return { ...DEFAULT_APPEARANCE };
  const { palette, opacity } = value as Partial<Appearance>;
  return {
    palette: typeof palette === 'string' && Object.hasOwn(PALETTES, palette)
      ? palette : DEFAULT_APPEARANCE.palette,
    opacity: typeof opacity === 'number' && Number.isFinite(opacity)
      ? Math.max(0, Math.min(100, Math.round(opacity))) : DEFAULT_APPEARANCE.opacity,
  };
}
