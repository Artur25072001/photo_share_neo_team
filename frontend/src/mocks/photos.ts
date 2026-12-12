import type { Photo } from "../components/common/PhotoCard";

const base = [
  { title: "Захід сонця в горах", author: "Анастасія В.", tags: ["гори", "захід", "пейзаж", "природа"] },
  { title: "Повітряні кулі в небі", author: "Валерія", tags: ["повітрянікулі", "небо", "пригода"] },
  { title: "Кольоровий ринок у Марракеші", author: "Мірамі", tags: ["ринок", "марракеш", "подорожі"] },
  { title: "Морські хвилі", author: "Олександр", tags: ["море", "хвилі", "пляж"] },
  { title: "Засніжений зимовий ліс", author: "Іван", tags: ["зима", "сніг", "ліс"] },
  { title: "Перший сніг року", author: "Влад", tags: ["сніг", "зима", "холодно"] },
  { title: "Ідеальний капкейк", author: "Анна", tags: ["капкейк", "десерт", "солодке"] },
  { title: "Затишний ранок із кавою", author: "Макс", tags: ["кава", "ранок", "затишок"] },
  { title: "Домашня паста", author: "Дмитро", tags: ["паста", "домашнє", "їжа"] },
];

const ratings = [4.8, 4.5, 4.2, 3.9, 5, 3.5, 4.7, 4.0, 4.9];

export const mockPhotos: Photo[] = Array.from({ length: 27 }, (_, i) => {
  const b = base[i % base.length];
  const round = Math.floor(i / base.length);
  return {
    id: i + 1,
    imageUrl: `https://picsum.photos/seed/photo${i + 1}/600/600`,
    author: b.author,
    avatarUrl: `https://picsum.photos/seed/user${(i % base.length) + 1}/80/80`,
    title: round === 0 ? b.title : `${b.title} ${round + 1}`,
    tags: b.tags,
    rating: ratings[i % ratings.length],
    ratingCount: 20 + i * 7,
    createdAt: new Date(2025, 1, 1 + (i % 28), 8 + (i % 12), (i * 7) % 60).toISOString(),
  };
});