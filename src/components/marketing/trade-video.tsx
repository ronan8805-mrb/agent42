import { useState } from "react";

/** A trade page's video. If it can't load (not uploaded yet), the trade's photo shows instead. */
export function TradeVideo({ src, poster }: { src: string; poster: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <img src={poster} alt="" className="aspect-video w-full object-cover" />;
  return (
    <video src={src} poster={poster} controls playsInline preload="metadata" onError={() => setFailed(true)} className="aspect-video w-full bg-black">
      Your browser can't play this video.
    </video>
  );
}
