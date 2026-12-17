import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { TRADE_PAGES } from "@/lib/ansr/trade-pages";
import { TRADE_VIDEOS, TRADE_VIDEO_BUCKET, tradeForVideoFile, tradeVideoUrl } from "@/lib/ansr/trade-videos";

/**
 * Master control → Trade videos: upload the ad pack (one .mp4 per trade) to file storage. Pick the
 * whole ANSR_Ads_87 folder: each file is matched to its trade by name and saved as <trade id>.mp4,
 * which is what the trade pages (and the links in outreach emails) play.
 */
export function AdminTradeVideos() {
  const [have, setHave] = useState<Set<string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; now: string; failed: string[]; skipped: string[] } | null>(null);
  const folder = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    const { data } = await supabase.storage.from(TRADE_VIDEO_BUCKET).list("", { limit: 500 });
    setHave(new Set((data ?? []).map((f) => f.name.replace(/\.mp4$/, ""))));
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  // A webkitdirectory input (pick a whole folder): React doesn't know the attribute, so set it here.
  useEffect(() => {
    folder.current?.setAttribute("webkitdirectory", "");
    folder.current?.setAttribute("directory", "");
  }, []);

  const rows = useMemo(() => {
    const label = new Map(TRADE_PAGES.map((t) => [t.id, t.label]));
    return Object.keys(TRADE_VIDEOS).map((id) => ({ id, label: label.get(id) ?? "Other (no trade page)" }));
  }, []);
  const missing = rows.filter((r) => have && !have.has(r.id));

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    const picked = [...list].filter((f) => /\.mp4$/i.test(f.name));
    const jobs = picked.map((f) => ({ f, id: tradeForVideoFile(f.name) })).filter((j): j is { f: File; id: string } => !!j.id);
    const skipped = picked.filter((f) => !tradeForVideoFile(f.name)).map((f) => f.name);
    if (!jobs.length) return toast.error("None of those files match a trade. Pick the ANSR_Ads_87 folder.");
    setBusy(true);
    const p = { done: 0, total: jobs.length, now: "", failed: [] as string[], skipped };
    setProgress({ ...p });
    // Two at a time: quick, without choking a home connection.
    let next = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const { f, id } = jobs[next++];
        p.now = f.name;
        setProgress({ ...p });
        const { error } = await supabase.storage
          .from(TRADE_VIDEO_BUCKET)
          .upload(`${id}.mp4`, f, { upsert: true, contentType: "video/mp4", cacheControl: "86400" });
        if (error) p.failed.push(`${f.name}: ${error.message}`);
        p.done++;
        setProgress({ ...p });
      }
    };
    await Promise.all([worker(), worker()]);
    setBusy(false);
    p.now = "";
    setProgress({ ...p });
    toast[p.failed.length ? "error" : "success"](p.failed.length ? `${p.failed.length} didn't upload` : `${p.done} videos uploaded`);
    await reload();
  }

  return (
    <section className="rounded-2xl border border-[#232328] bg-[#121214] p-4 sm:p-5">
      <h2 className="text-lg font-semibold">Trade videos</h2>
      <p className="mt-1 text-sm text-[#A1A1AA]">
        The video at the top of each trade page (ansrmycall.com/industries/…), which is the link to put in outreach emails. Pick the
        ANSR_Ads_87 folder: each file is matched to its trade by name. Uploading a file again replaces that trade's video.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input ref={folder} type="file" multiple className="hidden" onChange={(e) => void upload(e.target.files)} />
        <input ref={files} type="file" multiple accept="video/mp4" className="hidden" onChange={(e) => void upload(e.target.files)} />
        <button
          disabled={busy}
          onClick={() => folder.current?.click()}
          className="inline-flex min-h-10 items-center rounded-full bg-[#D4FF3F] px-4 text-sm font-semibold text-[#0A0A0B] disabled:opacity-50"
        >
          Upload the whole folder
        </button>
        <button
          disabled={busy}
          onClick={() => files.current?.click()}
          className="inline-flex min-h-10 items-center rounded-full border border-[#3F3F46] px-4 text-sm font-semibold disabled:opacity-50"
        >
          Upload some videos
        </button>
        <span className="text-sm text-[#A1A1AA]">
          {have === null ? "Checking…" : `${rows.length - missing.length} of ${rows.length} uploaded`}
        </span>
      </div>

      {progress ? (
        <div className="mt-3 rounded-xl border border-[#232328] bg-[#0A0A0B] p-3 text-sm">
          <div className="h-2 overflow-hidden rounded-full bg-[#1F1F23]">
            <div className="h-full bg-[#D4FF3F] transition-all" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
          </div>
          <p className="mt-2 text-[#D4D4D8]">
            {progress.done} of {progress.total} uploaded{progress.now ? ` · now: ${progress.now}` : busy ? "" : " · finished"}
          </p>
          {busy ? <p className="mt-1 text-xs text-[#8B8B93]">Keep this page open until it finishes.</p> : null}
          {progress.failed.length ? <p className="mt-1 text-xs text-[#FFA3A3]">Didn't upload: {progress.failed.join(" · ")}</p> : null}
          {progress.skipped.length ? <p className="mt-1 text-xs text-[#8B8B93]">Not matched to a trade: {progress.skipped.join(", ")}</p> : null}
        </div>
      ) : null}

      <ul className="mt-4 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => {
          const ok = have?.has(r.id);
          return (
            <li key={r.id} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-[#0A0A0B] px-3 py-2 text-sm">
              <span className="min-w-0 truncate">{r.label}</span>
              {ok ? (
                <a href={r.id === "other" ? tradeVideoUrl(r.id) : `/industries/${r.id}`} target="_blank" rel="noreferrer" className="flex-none text-xs font-semibold text-[#D4FF3F] no-underline">
                  ✓ View
                </a>
              ) : (
                <span className="flex-none text-xs text-[#8B8B93]">{have ? "Not uploaded" : "…"}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
