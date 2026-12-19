import type { Photo, PersonRef, Rating } from "../api/types";

// Тестові дані у такому ж форматі, як відповідає бекенд.
// Використовуються лише коли в .env.local стоїть VITE_MOCK_AUTH=true.

export const mockPeople: PersonRef[] = [
  { id: "u-ivanka", username: "ivanka", name: "Іванка" },
  { id: "u-anastasiia", username: "anastasiia", name: "Анастасія В." },
  { id: "u-valeriia", username: "valeriia", name: "Валерія" },
  { id: "u-mirami", username: "mirami", name: "Мірамі" },
  { id: "u-oleksandr", username: "oleksandr", name: "Олександр" },
  { id: "u-ivan", username: "ivan", name: "Іван" },
  { id: "u-vlad", username: "vlad", name: "Влад" },
  { id: "u-anna", username: "anna", name: "Анна" },
  { id: "u-dmytro", username: "dmytro", name: "Дмитро" },
];

const base = [
  { text: "Захід сонця в горах", tags: ["гори", "захід", "пейзаж", "природа"] },
  { text: "Повітряні кулі в небі", tags: ["небо", "пригода", "подорожі"] },
  { text: "Кольоровий ринок у Марракеші", tags: ["ринок", "марракеш", "подорожі"] },
  { text: "Морські хвилі", tags: ["море", "хвилі", "пляж"] },
  { text: "Засніжений зимовий ліс", tags: ["зима", "сніг", "ліс"] },
  { text: "Перший сніг року", tags: ["сніг", "зима", "холодно"] },
  { text: "Ідеальний капкейк", tags: ["капкейк", "десерт", "солодке"] },
  { text: "Затишний ранок із кавою", tags: ["кава", "ранок", "затишок"] },
  { text: "Домашня паста", tags: ["паста", "домашнє", "їжа"] },
];

export const mockPhotos: Photo[] = Array.from({ length: 27 }, (_, i) => {
  const b = base[i % base.length];
  const round = Math.floor(i / base.length);
  const seed = `photo${i + 1}`;
  const author =
    i % 9 < 4 ? mockPeople[0] : mockPeople[1 + (i % (mockPeople.length - 1))];
  const created = new Date(2025, 2, 27 - i, 10, (i * 13) % 60).toISOString();

  return {
    id: `photo-${i + 1}`,
    imageUrl: `https://picsum.photos/seed/${seed}/1200/900`,
    publicId: `photo_share/${seed}`,
    description: `${b.text}${round > 0 ? ` ${round + 1}` : ""}. Чудовий момент, яким хочеться поділитися з усіма.`,
    urls: {
      thumb: `https://picsum.photos/seed/${seed}/200/200`,
      card: `https://picsum.photos/seed/${seed}/600/450`,
      full: `https://picsum.photos/seed/${seed}/1200/900`,
    },
    tags: b.tags.map((name) => ({ id: `tag-${name}`, name })),
    author,
    rating: 0,
    ratingCount: 0,
    createdAt: created,
    updatedAt: created,
  };
});

export const mockRatings = new Map<string, Rating[]>();

// Середній рейтинг і кількість оцінок рахуємо з оцінок, як це робить бекенд
export function recalcRating(photo: Photo) {
  const list = mockRatings.get(photo.id) ?? [];
  photo.ratingCount = list.length;
  photo.rating = list.length
    ? Math.round((list.reduce((sum, r) => sum + r.value, 0) / list.length) * 10) / 10
    : 0;
}

mockPhotos.forEach((photo, i) => {
  const others = mockPeople.filter((p) => p.id !== photo.author.id);
  const count = 2 + (i % 4);
  const list: Rating[] = Array.from({ length: count }, (_, k) => {
    const person = others[(i + k) % others.length];
    return {
      id: `rating-${i}-${k}`,
      value: 3 + ((i + k) % 3),
      author: person,
      createdAt: photo.createdAt,
    };
  });
  mockRatings.set(photo.id, list);
  recalcRating(photo);
});
