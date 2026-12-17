export const PALETTES = {
  paper: { accent: '#af391d', primary: '#b33d20', background: '#f7f7f3' },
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
  speed: number;
  strength: number;
  followPointer: boolean;
}

export const DEFAULT_APPEARANCE: Appearance = {
  palette: 'paper', opacity: 42, speed: 0, strength: 55, followPointer: false,
};

function percent(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value))) : fallback;
}

export function parseAppearance(value: unknown): Appearance {
  if (!value || typeof value !== 'object') return { ...DEFAULT_APPEARANCE };
  const { palette, opacity, speed, strength, followPointer } = value as Partial<Appearance>;
  return {
    palette: typeof palette === 'string' && Object.hasOwn(PALETTES, palette)
      ? palette : DEFAULT_APPEARANCE.palette,
    opacity: percent(opacity, DEFAULT_APPEARANCE.opacity),
    speed: percent(speed, DEFAULT_APPEARANCE.speed),
    strength: percent(strength, DEFAULT_APPEARANCE.strength),
    followPointer: followPointer === true,
  };
}
