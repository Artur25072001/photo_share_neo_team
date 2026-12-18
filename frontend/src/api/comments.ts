import { api, ApiError } from "./client";
import type { Comment, User } from "./types";
import { mockPeople } from "../mocks/photos";

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const store = new Map<string, Comment[]>();
let nextId = 1;

function seed(photoId: string): Comment[] {
  const now = Date.now();
  const before = (hours: number) => new Date(now - hours * 3600_000).toISOString();
  const make = (index: number, text: string, hours: number): Comment => ({
    id: `comment-${nextId++}`,
    text,
    photoId,
    author: mockPeople[index],
    createdAt: before(hours),
    updatedAt: before(hours),
  });
  return [
    make(1, "Ця фотографія просто чарівна! Атмосфера передана неймовірно, а кольори виглядають дуже природно.", 30),
    make(8, "Мені дуже сподобалась ця фотографія! Хотілося б побачити більше таких знімків.", 20),
  ];
}

function list(photoId: string): Comment[] {
  let comments = store.get(photoId);
  if (!comments) {
    comments = seed(photoId);
    store.set(photoId, comments);
  }
  return comments;
}

// Бекенд віддає коментарі від старих до нових
export async function fetchComments(photoId: string): Promise<Comment[]> {
  if (MOCK) {
    await wait(250);
    return [...list(photoId)];
  }
  return api.get<Comment[]>(`/photos/${encodeURIComponent(photoId)}/comments`);
}

export async function addComment(photoId: string, user: User, text: string): Promise<Comment> {
  if (MOCK) {
    await wait(250);
    const now = new Date().toISOString();
    const comment: Comment = {
      id: `comment-${nextId++}`,
      text,
      photoId,
      author: { id: user.id, username: user.username, name: user.name },
      createdAt: now,
      updatedAt: now,
    };
    list(photoId).push(comment);
    return comment;
  }
  return api.post<Comment>(`/photos/${encodeURIComponent(photoId)}/comments`, { text });
}

export async function updateComment(photoId: string, id: string, text: string): Promise<Comment> {
  if (MOCK) {
    await wait(250);
    const comment = list(photoId).find((c) => c.id === id);
    if (!comment) throw new ApiError(404, "Коментар не знайдено");
    comment.text = text;
    comment.updatedAt = new Date().toISOString();
    return { ...comment };
  }
  return api.put<Comment>(`/comments/${encodeURIComponent(id)}`, { text });
}

export async function deleteComment(photoId: string, id: string): Promise<void> {
  if (MOCK) {
    await wait(250);
    store.set(
      photoId,
      list(photoId).filter((c) => c.id !== id)
    );
    return;
  }
  await api.delete(`/comments/${encodeURIComponent(id)}`);
}
