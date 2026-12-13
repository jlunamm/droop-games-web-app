// Player colours. All palette colours keep dark text readable (contrast ≥ 5:1).
export const QUICK = ['#FF9F43', '#5B8CFF', '#3DDC97', '#FF6FA8', '#A78BFA', '#FFD166'];
export const PALETTE = ['#F8BFBF', '#F8D4BF', '#F8E3BF', '#F8F0BF', '#E0F8BF', '#BFF8D2', '#BFF8EC', '#BFECF8', '#BFD7F8', '#C3BFF8', '#E0BFF8', '#F8BFE5', '#F88C8C', '#F8B38C', '#F8D08C', '#F8E98C', '#CBF88C', '#8CF8B0', '#8CF8E2', '#8CE2F8', '#8CB9F8', '#958CF8', '#CB8CF8', '#F88CD4', '#F75F5F', '#F7975F', '#F7BF5F', '#F7E25F', '#B7F75F', '#5FF792', '#5FF7D8', '#5FD8F7', '#5F9EF7', '#7E72F8', '#B75FF7', '#F75FC4', '#F33F3F', '#F27B36', '#F2AD36', '#F2D936', '#A4F236', '#36F274', '#36F2CC', '#36CCF2', '#3684F2', '#7F74F6', '#B357F4', '#F236B3'];

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
/** Dark or white text, whichever reads better on this colour (custom colours can be dark). */
export function textOn(hex: string): string {
  const L = luminance(hex);
  return (L + 0.05) / (0.0055 + 0.05) >= (1.05) / (L + 0.05) ? '#0E1014' : '#FFFFFF';
}
export const sameColor = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();
