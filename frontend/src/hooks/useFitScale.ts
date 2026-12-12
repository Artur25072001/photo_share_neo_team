import { useEffect, useState } from "react";

export function useFitScale(width: number, height: number) {
  const [scale, setScale] = useState(() =>
    Math.min(window.innerWidth / width, window.innerHeight / height)
  );

  useEffect(() => {
    const update = () =>
      setScale(Math.min(window.innerWidth / width, window.innerHeight / height));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [width, height]);

  return scale;
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}