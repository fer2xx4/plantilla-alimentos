function parseHex(hex: string): [number, number, number] | null {
  const value = hex.trim().replace(/^#/, "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((c) => c + c)
          .join("")
      : value;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** Devuelve blanco o casi negro, el que mejor se lea sobre `background`. */
export function readableTextOn(background: string): "#ffffff" | "#161110" {
  const rgb = parseHex(background);
  if (!rgb) return "#ffffff";
  const bg = luminance(rgb);
  const contrastWhite = 1.05 / (bg + 0.05);
  const contrastDark = (bg + 0.05) / (luminance([22, 17, 16]) + 0.05);
  return contrastWhite >= contrastDark ? "#ffffff" : "#161110";
}
