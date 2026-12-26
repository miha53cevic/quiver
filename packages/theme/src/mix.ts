// The color arithmetic derive.ts needs to see a workbench color where the page paints it: CSS's
// `color-mix(in oklab, …)` (alpha premultiplied, as CSS mixes), a translucent color laid over an opaque
// one, WCAG contrast, and a distance in OKLab. Colors are `#rrggbbaa` (colors.ts's hexColor) in and out.

type Rgba = [number, number, number, number];

const toLinear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
const fromLinear = (channel: number) => (channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055);

/** `#rrggbbaa` as red, green, blue and alpha, 0–1 */
function rgba(color: string): Rgba {
  return [1, 3, 5, 7].map((offset) => parseInt(color.slice(offset, offset + 2), 16) / 255) as Rgba;
}

function hex([red, green, blue, alpha]: Rgba): string {
  const byte = (value: number) =>
    Math.round(Math.min(1, Math.max(0, value)) * 255)
      .toString(16)
      .padStart(2, '0');
  return '#' + [red, green, blue, alpha].map(byte).join('');
}

/** OKLab's L, a, b, and the alpha beside them */
function oklab([red, green, blue, alpha]: Rgba): Rgba {
  const [r, g, b] = [red, green, blue].map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    alpha,
  ];
}

function fromOklab([lightness, a, b, alpha]: Rgba): Rgba {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return [...linear.map((channel) => fromLinear(Math.min(1, Math.max(0, channel)))), alpha] as Rgba;
}

/** `color-mix(in oklab, a share, b)`: share is a's part, 0–1 */
export function mixOklab(a: string, share: number, b: string): string {
  const [first, second] = [oklab(rgba(a)), oklab(rgba(b))];
  const alpha = first[3] * share + second[3] * (1 - share);
  if (alpha === 0) return '#00000000';
  const channel = (index: number) =>
    (first[index]! * first[3] * share + second[index]! * second[3] * (1 - share)) / alpha;
  return hex(fromOklab([channel(0), channel(1), channel(2), alpha]));
}

/** A translucent color as it shows over an opaque one */
export function over(top: string, under: string): string {
  const [upper, lower] = [rgba(top), rgba(under)];
  const alpha = upper[3];
  return hex([0, 1, 2].map((index) => upper[index]! * alpha + lower[index]! * (1 - alpha)).concat(1) as Rgba);
}

/** WCAG's contrast ratio of two opaque colors, 1–21 */
export function contrast(a: string, b: string): number {
  const luminance = (color: string) => {
    const [red, green, blue] = rgba(color).map(toLinear) as Rgba;
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** How far apart two opaque colors look: OKLab's distance ×100, where under 3 is hard to tell apart */
export function distance(a: string, b: string): number {
  const [first, second] = [oklab(rgba(a)), oklab(rgba(b))];
  return Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]) * 100;
}
