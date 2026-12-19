import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import StarRating from "./StarRating";
import Tag from "./Tag";
import type { Photo } from "../../api/types";

export type { Photo };

function formatDate(iso: string) {
  return new Date(iso)
    .toLocaleString("uk-UA", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(",", "");
}

interface PhotoCardProps {
  photo: Photo;
  footer?: ReactNode; // замінює кнопку «Детальніше»
}

export default function PhotoCard({ photo, footer }: PhotoCardProps) {
  return (
    <article className="flex flex-col gap-3">
      <div className="relative">
        <img
          src={photo.urls.card}
          alt={photo.description ?? "Світлина"}
          loading="lazy"
          className="aspect-square w-full rounded-lg object-cover"
        />
        <Link
          to={`/photo/${photo.id}`}
          aria-label="Відкрити світлину"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md border border-white/80 text-white transition hover:bg-black/30"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 3 21 3 21 9" />
            <polyline points="9 21 3 21 3 15" />
            <line x1="21" y1="3" x2="14" y2="10" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
        </Link>
      </div>

      <Link
        to={`/profile/${encodeURIComponent(photo.author.username)}`}
        className="flex items-center gap-3 hover:underline"
      >
        <Avatar name={photo.author.name} />
        <span className="font-heading text-lg font-semibold text-navy">{photo.author.name}</span>
      </Link>

      <p className="line-clamp-2 min-h-12 font-heading text-base font-semibold text-primary-start">
        {photo.description || "Без опису"}
      </p>

      <div className="flex min-h-5 flex-wrap gap-x-2 gap-y-1 text-navy/60">
        {photo.tags.map((tag) => (
          <Tag key={tag.id}>{tag.name}</Tag>
        ))}
      </div>

      {photo.ratingCount > 0 ? (
        <StarRating value={photo.rating} count={photo.ratingCount} />
      ) : (
        <p className="text-xs text-navy/50">Оцінок поки немає</p>
      )}

      <div className="flex justify-between text-xs text-navy/70">
        <span>Опубліковано</span>
        <span>{formatDate(photo.createdAt)}</span>
      </div>

      {footer ?? (
        <Link
          to={`/photo/${photo.id}`}
          className="flex h-11 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end text-sm font-medium text-white hover:brightness-110"
        >
          Детальніше
        </Link>
      )}
    </article>
  );
}
