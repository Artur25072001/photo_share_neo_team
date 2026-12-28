// 1 оцінка, 2-4 оцінки, 5-20 оцінок, 21 оцінка ...
export function ratingsLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "оцінка";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "оцінки";
  return "оцінок";
}
