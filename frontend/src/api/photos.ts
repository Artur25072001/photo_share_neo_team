import { api, ApiError } from "./client";
import type { Photo, PhotoSort, PhotosPage, SortOrder, User } from "./types";
import { mockPhotos, mockPeople } from "../mocks/photos";

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface PhotoQuery {
  page: number;
  limit: number;
  search?: string;
  tag?: string;
  sort?: PhotoSort;
  order?: SortOrder;
  author?: string; // лише для модератора й адміністратора
}

export interface PhotoInput {
  description: string;
  tags: string[];
  file: File | null;
}

export async function fetchPhotos(q: PhotoQuery): Promise<PhotosPage> {
  const search = (q.search ?? "").trim();
  const tag = (q.tag ?? "").trim().toLowerCase().replace(/^#/, "");
  const author = (q.author ?? "").trim().toLowerCase();
  const sort: PhotoSort = q.sort ?? "date";
  const order: SortOrder = q.order ?? "desc";

  if (MOCK) {
    await wait(300);
    if (author && !mockPeople.some((p) => p.username === author)) {
      throw new ApiError(404, "Автора не знайдено");
    }
    const term = search.toLowerCase().replace(/^#/, "");
    const list = mockPhotos
      .filter(
        (p) =>
          (!term ||
            (p.description ?? "").toLowerCase().includes(term) ||
            p.tags.some((t) => t.name.includes(term))) &&
          (!tag || p.tags.some((t) => t.name === tag)) &&
          (!author || p.author.username === author)
      )
      .sort((a, b) => {
        const byDate = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        const diff = sort === "rating" ? a.rating - b.rating || byDate : byDate;
        return order === "asc" ? diff : -diff;
      });

    const start = (q.page - 1) * q.limit;
    const total = list.length;
    return {
      items: list.slice(start, start + q.limit),
      meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
    };
  }

  const params = new URLSearchParams({ page: String(q.page), limit: String(q.limit) });
  if (search) params.set("search", search);
  if (tag) params.set("tag", tag);
  if (author) params.set("author", author);
  if (q.sort) params.set("sort", sort);
  if (q.order) params.set("order", order);
  return api.get<PhotosPage>(`/photos?${params.toString()}`);
}

export async function fetchPhoto(id: string): Promise<Photo> {
  if (MOCK) {
    await wait(250);
    const photo = mockPhotos.find((p) => p.id === id);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    return { ...photo };
  }
  return api.get<Photo>(`/photos/${encodeURIComponent(id)}`);
}

export async function createPhoto(user: User, input: PhotoInput): Promise<Photo> {
  if (MOCK) {
    await wait(500);
    const url = input.file ? URL.createObjectURL(input.file) : "";
    const now = new Date().toISOString();
    const photo: Photo = {
      id: `photo-${Date.now()}`,
      imageUrl: url,
      publicId: `photo_share/${Date.now()}`,
      description: input.description || null,
      urls: { thumb: url, card: url, full: url },
      tags: input.tags.map((name) => ({ id: `tag-${name}`, name })),
      author: { id: user.id, username: user.username, name: user.name },
      rating: 0,
      ratingCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    mockPhotos.unshift(photo);
    return photo;
  }

  // Бекенд приймає лише поля file, description та tags (інші відхиляє з 400)
  const form = new FormData();
  if (input.file) form.append("file", input.file);
  form.append("description", input.description);
  input.tags.forEach((tagName) => form.append("tags", tagName));
  return api.postForm<Photo>("/photos", form);
}

export async function updatePhoto(id: string, description: string): Promise<Photo> {
  if (MOCK) {
    await wait(300);
    const photo = mockPhotos.find((p) => p.id === id);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    photo.description = description || null;
    photo.updatedAt = new Date().toISOString();
    return { ...photo };
  }
  // PUT змінює лише опис
  return api.put<Photo>(`/photos/${encodeURIComponent(id)}`, { description });
}

export async function deletePhoto(id: string): Promise<void> {
  if (MOCK) {
    await wait(300);
    const index = mockPhotos.findIndex((p) => p.id === id);
    if (index >= 0) mockPhotos.splice(index, 1);
    return;
  }
  await api.delete(`/photos/${encodeURIComponent(id)}`);
}
