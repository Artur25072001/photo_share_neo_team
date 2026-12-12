import { api } from "./client";
import type { Photo } from "../components/common/PhotoCard";
import { mockPhotos } from "../mocks/photos";

export type PhotoSort = "newest" | "oldest" | "rating";

export interface PhotoQuery {
  page: number;
  limit: number;
  search: string;
  minRating: number;
  date: string; // YYYY-MM-DD або порожній рядок
  sort: PhotoSort;
}

export interface PhotoPageResult {
  items: Photo[];
  total: number;
}

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";

async function mockFetch(q: PhotoQuery): Promise<PhotoPageResult> {
  await new Promise((resolve) => setTimeout(resolve, 400));

  const term = q.search.toLowerCase().replace(/^#/, "");
  let list = mockPhotos.filter((p) => {
    const matchesSearch =
      !term ||
      p.title.toLowerCase().includes(term) ||
      p.author.toLowerCase().includes(term) ||
      p.tags.some((t) => t.toLowerCase().includes(term));
    const matchesRating = !q.minRating || p.rating >= q.minRating;
    const matchesDate = !q.date || p.createdAt.startsWith(q.date);
    return matchesSearch && matchesRating && matchesDate;
  });

  list = [...list].sort((a, b) => {
    if (q.sort === "rating") return b.rating - a.rating;
    const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    return q.sort === "newest" ? diff : -diff;
  });

  const start = (q.page - 1) * q.limit;
  return { items: list.slice(start, start + q.limit), total: list.length };
}

export async function fetchPhotos(q: PhotoQuery): Promise<PhotoPageResult> {
  if (MOCK) return mockFetch(q);

  const params = new URLSearchParams({
    page: String(q.page),
    limit: String(q.limit),
    sort: q.sort,
  });
  if (q.search) params.set("search", q.search);
  if (q.minRating) params.set("minRating", String(q.minRating));
  if (q.date) params.set("date", q.date);

  // Формат відповіді {items, total} і назви параметрів звір із docs/API.md
  return api.get<PhotoPageResult>(`/photos?${params.toString()}`);
}