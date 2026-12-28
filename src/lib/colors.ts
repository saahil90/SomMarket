const COLOR_HEX_MAP: Record<string, string> = {
  // Titanium & Smartphone finishes
  'desert titanium': '#C7A989',
  'natural titanium': '#A8A29E',
  'black titanium': '#232326',
  'white titanium': '#F3F4F6',
  'ultramarine': '#3B5BDB',
  'teal': '#2A9D8F',
  'pink': '#E99EB4',
  'awesome graphite': '#373A40',
  'awesome olive': '#6E7A5F',
  'awesome navy': '#283854',
  'awesome iceblue': '#B8D0E0',
  'titanium gray': '#7B7D82',
  'titanium black': '#202124',
  'titanium silverblue': '#9EB1C4',
  'porcelain': '#F0ECE3',
  'obsidian': '#1F2024',
  'hazel': '#8A8D7F',
  'emerald green': '#265E47',
  'silver ceramic': '#D4D6DA',

  // Neutrals & Basics
  'black': '#18181B',
  'matte black': '#222225',
  'deep black': '#141416',
  'space black': '#1D1E22',
  'washed black': '#2E3035',
  'jet black': '#111113',
  'white': '#FAFAFA',
  'off-white': '#F2EFE9',
  'ivory': '#F4EFE4',
  'cream': '#EDE6D8',
  'silver': '#C8CCD0',
  'platinum silver': '#D1D3D6',
  'pike silver': '#BFC4C9',
  'starlight': '#E6DDD0',
  'gray': '#6B7280',
  'grey': '#6B7280',
  'graphite': '#45474D',
  'graphite gray': '#4B4E54',
  'space gray': '#52555C',
  'eclipse gray': '#3E424A',
  'slate titanium': '#5C646B',
  'charcoal': '#36393F',
  'gunmetal': '#42474E',

  // Blues & Greens
  'midnight': '#1F2937',
  'navy': '#1E3A5F',
  'navy blue': '#1E3A5F',
  'sky blue': '#7BAFD4',
  'blue': '#2563EB',
  'indigo': '#2E3A59',
  'raw indigo': '#2B354F',
  'green': '#3B6E52',
  'olive': '#5F6B4E',
  'sand olive': '#8D8B6F',
  'khaki': '#A99978',

  // Browns, Golds & Warm tones
  'gold': '#C6A15B',
  'champagne': '#D8C39E',
  'rose gold': '#C89D8B',
  'cognac': '#8C4E27',
  'classic cognac': '#8C4E27',
  'saddle brown': '#7A4928',
  'brown': '#6B4423',
  'beige': '#D5C6AE',
  'sand': '#CBB99B',
  'burgundy': '#6D2434',
  'red': '#B91C1C',
  'amber': '#B4691E',
  'orange': '#C85A27',

  // Audio / Gaming accents
  'anodized black': '#202226',
  'frost white': '#ECEEF0',
  'phantom black': '#1A1B1E',
  'smoked gray': '#595E66',
  'dark amber': '#6A4624',
  'classic clear': '#E8ECEF',
};

export function getColorHex(colorName: string | undefined | null): string {
  if (!colorName) return '#9CA3AF';
  const normalized = colorName.trim().toLowerCase();
  if (COLOR_HEX_MAP[normalized]) return COLOR_HEX_MAP[normalized];
  // Partial keyword match fallback
  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return hex;
    }
  }
  return '#71717A';
}

export function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.78;
}
