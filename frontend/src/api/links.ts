import { api, ApiError } from "./client";
import type { TransformationName, TransformedLink } from "./types";
import { mockPhotos } from "../mocks/photos";

const MOCK = import.meta.env.VITE_MOCK_AUTH === "true";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Набір трансформацій визначає бекенд (transformations.service.ts)
export const TRANSFORMATIONS: { value: TransformationName; label: string; hint: string }[] = [
  { value: "thumb", label: "Мініатюра", hint: "200×200" },
  { value: "card", label: "Картка", hint: "600×450" },
  { value: "full", label: "Повний розмір", hint: "до 1200 px" },
];

const store = new Map<string, TransformedLink[]>();

// Тестовий «QR» для режиму без бекенду (його не можна відсканувати)
function fakeQr(text: string) {
  const size = 25;
  let seed = 0;
  for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  let cells = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const finder =
        (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
      let on: boolean;
      if (finder) {
        const fx = x % (size - 7);
        const fy = y % (size - 7);
        const edge = fx === 0 || fx === 6 || fy === 0 || fy === 6;
        const core = fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4;
        on = edge || core;
      } else {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        on = (seed >>> 16) % 2 === 0;
      }
      if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${size + 2} ${size + 2}"><rect x="-1" y="-1" width="${size + 2}" height="${size + 2}" fill="white"/>${cells}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export async function fetchLinks(photoId: string): Promise<TransformedLink[]> {
  if (MOCK) {
    await wait(250);
    return [...(store.get(photoId) ?? [])];
  }
  return api.get<TransformedLink[]>(`/photos/${encodeURIComponent(photoId)}/links`);
}

export async function createLink(
  photoId: string,
  transformation: TransformationName
): Promise<TransformedLink> {
  if (MOCK) {
    await wait(300);
    const photo = mockPhotos.find((p) => p.id === photoId);
    if (!photo) throw new ApiError(404, "Світлину не знайдено");
    const url = photo.urls[transformation];
    const link: TransformedLink = {
      id: `link-${Date.now()}`,
      transformation,
      url,
      qrCode: fakeQr(url),
      createdAt: new Date().toISOString(),
    };
    store.set(photoId, [link, ...(store.get(photoId) ?? [])]);
    return link;
  }
  return api.post<TransformedLink>(`/photos/${encodeURIComponent(photoId)}/links`, {
    transformation,
  });
}
