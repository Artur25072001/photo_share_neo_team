import { useSearchParams } from "react-router-dom";
import PhotoFeed from "../components/feed/PhotoFeed";

export default function SearchPage() {
  const [params] = useSearchParams();

  return (
    <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
      <h1 className="mb-8 border-b border-navy/20 pb-4 font-heading text-2xl font-bold uppercase text-navy md:text-3xl">
        Пошук світлин
      </h1>
      <PhotoFeed
        advanced
        initial={{ search: params.get("search") ?? "", tag: params.get("tag") ?? "" }}
      />
    </div>
  );
}
