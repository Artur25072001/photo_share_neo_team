import PhotoCard, { type Photo } from "../components/common/PhotoCard";

const photos: Photo[] = [
  {
    id: 1,
    imageUrl: "https://picsum.photos/seed/a/600/600",
    author: "Анастасія В.",
    avatarUrl: "https://picsum.photos/seed/u1/80/80",
    title: "Захід сонця в горах",
    tags: ["гори", "західсонця", "пейзаж", "природа", "спокій"],
    rating: 4.5,
    ratingCount: 120,
    createdAt: "10.02.2025 20:40",
  },
  {
    id: 2,
    imageUrl: "https://picsum.photos/seed/b/600/600",
    author: "Валерія",
    avatarUrl: "https://picsum.photos/seed/u2/80/80",
    title: "Повітряні кулі в небі",
    tags: ["повітрянікулі", "небо", "пригода"],
    rating: 4,
    ratingCount: 80,
    createdAt: "03.03.2025 02:20",
  },
  {
    id: 3,
    imageUrl: "https://picsum.photos/seed/c/600/600",
    author: "Мірамі",
    avatarUrl: "https://picsum.photos/seed/u3/80/80",
    title: "Кольоровий ринок у Марракеші",
    tags: ["ринок", "марракеш", "подорожі"],
    rating: 4.8,
    ratingCount: 45,
    createdAt: "01.03.2025 00:00",
  },
];

export default function WelcomePage() {
  return (
    <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
      <h1 className="mb-8 border-b border-navy/20 pb-4 font-heading text-2xl font-bold uppercase text-navy md:text-3xl">
        Відкривайте, діліться та надихайте кожним знімком
      </h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo) => (
          <PhotoCard key={photo.id} photo={photo} />
        ))}
      </div>
    </div>
  );
}