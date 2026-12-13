import { api, ApiError } from "./client";
import type { Photo } from "../components/common/PhotoCard";
import type { User } from "../context/AuthContext";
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

export type PhotoFilter = "normal" | "fade" | "fade-warm" | "fade-cool";

export interface Transformation {
  resize: number; // від -100 до 100
  scale: number; // від -100 до 100
  filter: PhotoFilter;
}

export interface PhotoInput {
  title: string;
  description: string;
  tags: string[];
  location: string;
  transformation: Transformation;
  file?: File | null;
}

export interface PhotoDetails extends Photo {
  description: string;
  authorUsername?: string;
}

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Тимчасові дані для режиму без бекенду
const mockDescriptions = new Map<number, string>();
const mockOwners = new Map<number, string>();

function slug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_|_$/g, "");
}

function toDetails(p: Photo): PhotoDetails {
  return {
    ...p,
    description:
      mockDescriptions.get(p.id) ??
      `Чудова світлина «${p.title}». Автор ділиться атмосферою цього моменту та запрошує вас до обговорення.`,
    authorUsername: mockOwners.get(p.id) ?? slug(p.author),
  };
}

async function mockFetch(q: PhotoQuery): Promise<PhotoPageResult> {
  await wait(400);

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

  // Формат відповіді {items, total} і назви параметрів звір із Swagger
  return api.get<PhotoPageResult>(`/photos?${params.toString()}`);
}

export async function fetchPhoto(id: number): Promise<PhotoDetails> {
  if (MOCK) {
    await wait(300);
    const photo = mockPhotos.find((p) => p.id === id);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    return toDetails(photo);
  }
  return api.get<PhotoDetails>(`/photos/${id}`);
}

export async function createPhoto(user: User, input: PhotoInput): Promise<PhotoDetails> {
  if (MOCK) {
    await wait(600);
    const id = Math.max(0, ...mockPhotos.map((p) => p.id)) + 1;
    const photo: Photo = {
      id,
      imageUrl: input.file ? URL.createObjectURL(input.file) : "",
      author: user.name,
      avatarUrl: user.avatarUrl ?? `https://picsum.photos/seed/user-${user.username}/80/80`,
      title: input.title,
      tags: input.tags,
      rating: 0,
      ratingCount: 0,
      createdAt: new Date().toISOString(),
      location: input.location || undefined,
    };
    mockPhotos.unshift(photo);
    mockDescriptions.set(id, input.description);
    mockOwners.set(id, user.username);
    return toDetails(photo);
  }

  // Назви полів і формат тегів/трансформацій звір зі Swagger (issue #16)
  const form = new FormData();
  if (input.file) form.append("image", input.file);
  form.append("title", input.title);
  form.append("description", input.description);
  form.append("location", input.location);
  form.append("tags", JSON.stringify(input.tags));
  form.append("transformation", JSON.stringify(input.transformation));
  return api.postForm<PhotoDetails>("/photos", form);
}

export async function updatePhoto(id: number, input: PhotoInput): Promise<PhotoDetails> {
  if (MOCK) {
    await wait(500);
    const photo = mockPhotos.find((p) => p.id === id);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    photo.title = input.title;
    photo.tags = input.tags;
    photo.location = input.location || undefined;
    mockDescriptions.set(id, input.description);
    return toDetails(photo);
  }

  return api.put<PhotoDetails>(`/photos/${id}`, {
    title: input.title,
    description: input.description,
    location: input.location,
    tags: input.tags,
    transformation: input.transformation,
  });
}