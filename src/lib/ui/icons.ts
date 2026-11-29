/**
 * The app's only icons: ten hand-drawn line glyphs on a 24 × 24 grid, drawn at 1.5 px stroke.
 * Each icon is a list of SVG path strings (circles and rectangles written as paths).
 */
export const ICONS = {
  today: [
    'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
    'M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4'
  ],
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.2V21h14V9.2', 'M10 21v-6h4v6'],
  swap: ['M4 8h14', 'M14.5 4.5 18 8l-3.5 3.5', 'M20 16H6', 'M9.5 12.5 6 16l3.5 3.5'],
  people: [
    'M5 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
    'M14.5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0',
    'M2.5 20c.8-3.4 3-5.5 5.5-5.5s4.7 2.1 5.5 5.5',
    'M14 15.4c2.7-.7 5.3.8 6.5 4.6'
  ],
  ask: [
    'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    'M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.5v.6',
    'M12 17.2v.3'
  ],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4'],
  info: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 11v6', 'M12 7.4v.3'],
  wind: ['M3 8h10.5A2.5 2.5 0 1 0 11 5.5', 'M3 12h15a3 3 0 1 1-3 3', 'M3 16h6'],
  window: ['M5 3h14v18H5z', 'M12 3v18', 'M5 12h14'],
  leaf: ['M5 19c0-8.5 5-14 15-14 0 10-5.5 15-14 15', 'M5 19l8.5-8.5']
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICONS;
