import type { Photo } from "../components/common/PhotoCard";

const titles = [
  "Захід сонця в горах",
  "Повітряні кулі в небі",
  "Кольоровий ринок у Марракеші",
  "Морські хвилі",
  "Засніжений зимовий ліс",
  "Перший сніг року",
  "Ідеальний капкейк",
  "Затишний ранок із кавою",
  "Домашня паста",
];
const authors = [
  "Анастасія В.",
  "Валерія",
  "Мірамі",
  "Олександр",
  "Іван",
  "Влад",
  "Анна",
  "Макс",
  "Дмитро",
];

export const mockPhotos: Photo[] = titles.map((title, i) => ({
  id: i + 1,
  imageUrl: `https://picsum.photos/seed/photo${i + 1}/600/600`,
  author: authors[i],
  avatarUrl: `https://picsum.photos/seed/user${i + 1}/80/80`,
  title,
  tags: ["природа", "подорожі", "атмосфера"],
  rating: 4.5,
  ratingCount: 120,
  createdAt: "10.02.2025 20:40",
}));