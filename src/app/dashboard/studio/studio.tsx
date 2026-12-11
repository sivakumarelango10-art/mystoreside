"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Ban, Check, Clapperboard, Copy, ImageIcon, ImagePlus, KeyRound, Loader2, Sparkles, Wand2, X } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { Segmented } from "@/components/builder/fields";
import { MediaPickerModal } from "@/components/builder/media-library";
import { cn, timeAgo } from "@/lib/utils";
import { formatUsd } from "@/lib/studio";
import { Img } from "@/components/img";

type Settings = { configured: boolean; source: "store" | "platform" | null; keyIdHint: string | null; platformCapUsd: number | null };
type Job = { id: string; kind: "IMAGE" | "VIDEO"; model: string; prompt: string; status: string; costMicros: number | null; resultUrl: string | null; outputs: string[]; error: string | null; createdAt: string };
type Model = "image" | "video" | "animate";

const RUNNING = ["queued", "in_progress", "completed", "saving"];
const STATUS: Record<string, string> = { queued: "Waiting in line", in_progress: "Generating", completed: "Saving to your library", saving: "Saving to your library", saved: "Ready", failed: "Failed", nsfw: "Blocked", canceled: "Cancelled" };

export function Studio() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const load = useCallback(() => api<Settings>("/api/studio/settings").then(setSettings).catch(() => setSettings({ configured: false, source: null, keyIdHint: null, platformCapUsd: null })), []);
  useEffect(() => {
    load();
  }, [load]);
  if (!settings) return <div className="skeleton h-64 !rounded-3xl" />;
  if (!settings.configured) return <Connect onDone={load} />;
  return <Workspace settings={settings} onDisconnect={load} />;
}

/* ───────────────────────── connect ───────────────────────── */

function Connect({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [keyId, setKeyId] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/studio/settings", { method: "PUT", body: { keyId, secret } });
      toast("Higgsfield connected");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't connect");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Card className="relative overflow-hidden p-7 sm:p-9">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-haldi/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-brand/15 blur-3xl" />
        <div className="relative">
          <span className="grid size-12 place-items-center rounded-2xl bg-night text-haldi"><Sparkles className="size-6" /></span>
          <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight">Studio-quality visuals without a photoshoot</h2>
          <ul className="mt-5 space-y-3 text-ink-2">
            <li className="flex gap-3"><ImageIcon className="mt-0.5 size-5 shrink-0 text-brand" />Lifestyle shots and banners in any shape, from square posts to 9:16 reels.</li>
            <li className="flex gap-3"><Clapperboard className="mt-0.5 size-5 shrink-0 text-brand" />5 to 15 second videos from a sentence, or bring a product photo to life.</li>
            <li className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand" />You see the price before every job, and failed jobs cost nothing.</li>
          </ul>
          <p className="mt-6 text-sm text-muted">AI Studio runs on Higgsfield. You pay Higgsfield directly for what you make; Storehub adds nothing on top.</p>
        </div>
      </Card>
      <Card className="p-7 sm:p-9">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><KeyRound className="size-5" /> Connect your Higgsfield account</h3>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-2">
          <li>Sign in at <a href="https://console.higgsfield.ai" target="_blank" rel="noreferrer" className="font-semibold text-brand underline underline-offset-2">console.higgsfield.ai</a> and add credits.</li>
          <li>Create an API key and copy its ID and secret.</li>
          <li>Paste both below. We check them, then store the secret encrypted.</li>
        </ol>
        <form onSubmit={save} className="mt-6 space-y-4">
          <Field label="Key ID"><Input value={keyId} onChange={(e) => setKeyId(e.target.value)} autoComplete="off" spellCheck={false} required /></Field>
          <Field label="Key secret" hint="Only ever used from our servers. It's never shown again, even to you."><Input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="new-password" required /></Field>
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-bad" role="alert">{error}</p>}
          <Button type="submit" variant="brand" loading={busy} className="w-full">Connect Higgsfield</Button>
        </form>
      </Card>
    </div>
  );
}

/* ───────────────────────── workspace ───────────────────────── */

function Workspace({ settings, onDisconnect }: { settings: Settings; onDisconnect: () => void }) {
  const toast = useToast();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [spent, setSpent] = useState(0);
  const refresh = useCallback(async () => {
    const r = await api<{ jobs: Job[]; monthSpendMicros: number }>("/api/studio/jobs");
    setJobs(r.jobs);
    setSpent(r.monthSpendMicros);
  }, []);
  useEffect(() => {
    refresh().catch(() => setJobs([]));
  }, [refresh]);

  // Poll each running job; the server saves results to the library as they finish.
  const running = (jobs ?? []).filter((j) => RUNNING.includes(j.status)).map((j) => j.id).join(",");
  useEffect(() => {
    if (!running) return;
    let stop = false;
    const tick = async () => {
      for (const id of running.split(",")) {
        try {
          const { job } = await api<{ job: Partial<Job> & { id: string } }>(`/api/studio/jobs/${id}`);
          if (stop) return;
          setJobs((list) => (list ?? []).map((j) => (j.id === id ? { ...j, ...job } : j)));
          if (job.status === "saved") toast("Saved to your media library");
        } catch {}
      }
      if (!stop) refresh().catch(() => {});
    };
    const t = setInterval(tick, 5000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [running, refresh, toast]);

  async function disconnect() {
    if (!confirm("Disconnect your Higgsfield keys? Your saved images and videos stay in your library.")) return;
    await api("/api/studio/settings", { method: "DELETE" }).catch(() => null);
    onDisconnect();
  }

  const cap = settings.platformCapUsd ? settings.platformCapUsd * 1_000_000 : null;
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_1fr]">
      <div className="space-y-6">
        <Generator onCreated={(j) => setJobs((x) => [j, ...(x ?? [])])} />
        <Card className="p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="font-semibold">This month</h3>
            <span className="font-display text-2xl font-semibold tabular-nums">{formatUsd(spent)}</span>
          </div>
          {cap !== null && (
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-sand"><motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (spent / cap) * 100)}%` }} /></div>
              <p className="mt-1.5 text-xs text-muted">{formatUsd(Math.max(0, cap - spent))} left of your {formatUsd(cap)} monthly allowance on Storehub&apos;s account.</p>
            </div>
          )}
          <p className="mt-3 text-xs text-muted">Estimated from Higgsfield&apos;s prices when each job starts. Failed and blocked jobs aren&apos;t charged.</p>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm">
            <span className="text-muted">{settings.source === "store" ? <>Your keys, {settings.keyIdHint}</> : "Storehub's shared account"}</span>
            {settings.source === "store" && <button onClick={disconnect} className="font-semibold text-bad hover:underline">Disconnect</button>}
          </div>
        </Card>
      </div>
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Your creations</h2>
          <Link href="/dashboard/media" className="text-sm font-semibold text-brand hover:underline">Open media library</Link>
        </div>
        {jobs === null ? (
          <div className="grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton aspect-[4/3] !rounded-3xl" />)}</div>
        ) : jobs.length === 0 ? (
          <Card className="grid place-items-center px-6 py-20 text-center">
            <Wand2 className="size-8 text-muted" />
            <p className="mt-3 font-semibold">Nothing made yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted">Describe a scene on the left. Try “handloom saree draped on a wooden chair, soft morning light, terracotta wall”.</p>
          </Card>
        ) : (
          <motion.ul layout className="grid gap-4 sm:grid-cols-2">
            <AnimatePresence initial={false}>
              {jobs.map((j) => <JobCard key={j.id} job={j} onChange={refresh} />)}
            </AnimatePresence>
          </motion.ul>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── generator ───────────────────────── */

function Generator({ onCreated }: { onCreated: (j: Job) => void }) {
  const toast = useToast();
  const [model, setModel] = useState<Model>("image");
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState("1:1");
  const [count, setCount] = useState<1 | 4>(1);
  const [duration, setDuration] = useState<5 | 10 | 15>(5);
  const [resolution, setResolution] = useState("1080p");
  const [imageUrl, setImageUrl] = useState("");
  const [picking, setPicking] = useState(false);
  const [price, setPrice] = useState<{ state: "idle" | "loading" | "ok" | "error"; micros?: number | null }>({ state: "idle" });
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  const body = model === "image" ? { model, prompt, aspect, resolution, count } : model === "video" ? { model, prompt, duration, resolution } : { model, prompt, imageUrl, duration, resolution };
  const ready = prompt.trim().length >= 3 && (model !== "animate" || imageUrl);
  const key = JSON.stringify(body);

  useEffect(() => {
    if (model === "image" && resolution === "480p") setResolution("720p");
  }, [model, resolution]);

  // Debounced, free price check whenever the settings change.
  useEffect(() => {
    if (!ready) return setPrice({ state: "idle" });
    const n = ++seq.current;
    setPrice({ state: "loading" });
    const t = setTimeout(() => {
      api<{ costMicros: number | null }>("/api/studio/estimate", { body: JSON.parse(key) })
        .then((r) => n === seq.current && setPrice({ state: "ok", micros: r.costMicros }))
        .catch(() => n === seq.current && setPrice({ state: "error" }));
    }, 700);
    return () => clearTimeout(t);
  }, [key, ready]);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ job: Job }>("/api/studio/jobs", { body });
      onCreated({ ...r.job, createdAt: String(r.job.createdAt) });
      toast(model === "image" ? "Generating your image" : "Generating your video. This takes a minute or two.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't start", "error");
    } finally {
      setBusy(false);
    }
  }

  const resOptions: [string, string][] = model === "animate" ? [["480p", "480p"], ["720p", "720p"], ["1080p", "1080p"]] : [["720p", "720p"], ["1080p", "1080p"]];
  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={generate} className="space-y-5">
        <Segmented label="What to make" value={model} onChange={(v) => setModel(v as Model)} options={[["image", "Image"], ["video", "Video"], ["animate", "Animate photo"]]} />
        {model === "animate" && (
          <div>
            <span className="label">Photo to animate</span>
            <button type="button" onClick={() => setPicking(true)} className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-line p-3 text-left text-sm hover:border-ink/30">
              {imageUrl ? <Img src={imageUrl} alt="" className="size-14 rounded-xl object-cover" /> : <span className="grid size-14 place-items-center rounded-xl bg-sand"><ImagePlus className="size-5 text-muted" /></span>}
              <span className="font-semibold">{imageUrl ? "Change photo" : "Pick from your media library"}</span>
            </button>
            <MediaPickerModal open={picking} onClose={() => setPicking(false)} onPick={setImageUrl} selected={imageUrl} />
          </div>
        )}
        <Field label={model === "animate" ? "How should it move?" : "Describe it"} hint={`${prompt.length}/1500`}>
          <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} maxLength={1500} required placeholder={model === "image" ? "Brass diyas on a marble ledge at dusk, marigold petals, warm bokeh, product photo" : model === "video" ? "Slow pan across stacked indigo block-print cushions in a sunlit room" : "Fabric gently sways in a breeze, camera slowly pushes in"} />
        </Field>
        {model === "image" && (
          <>
            <div><span className="label">Shape</span><Segmented label="Shape" value={aspect} onChange={setAspect} options={[["1:1", "Square"], ["4:3", "4:3"], ["3:4", "3:4"], ["16:9", "Wide"], ["9:16", "Story"]]} /></div>
            <div><span className="label">How many</span><Segmented label="How many" value={String(count)} onChange={(v) => setCount(Number(v) as 1 | 4)} options={[["1", "1 image"], ["4", "4 variations"]]} /></div>
          </>
        )}
        {model !== "image" && <div><span className="label">Length</span><Segmented label="Length" value={String(duration)} onChange={(v) => setDuration(Number(v) as 5 | 10 | 15)} options={[["5", "5 sec"], ["10", "10 sec"], ["15", "15 sec"]]} /></div>}
        <div><span className="label">Quality</span><Segmented label="Quality" value={resolution} onChange={setResolution} options={resOptions} /></div>
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className="text-sm text-muted" aria-live="polite">
            {price.state === "loading" ? <span className="inline-flex items-center gap-1.5"><Loader2 className="size-3.5 animate-spin" /> Checking price</span>
              : price.state === "ok" ? (price.micros != null ? <>About <b className="text-ink">{formatUsd(price.micros)}</b></> : "Price shown after it runs")
              : price.state === "error" ? "Couldn't check the price" : "Price appears here"}
          </span>
          <Button type="submit" variant="haldi" loading={busy} disabled={!ready}><Sparkles className="size-4" /> Generate</Button>
        </div>
      </form>
    </Card>
  );
}

/* ───────────────────────── results ───────────────────────── */

function JobCard({ job: j, onChange }: { job: Job; onChange: () => void }) {
  const toast = useToast();
  const running = RUNNING.includes(j.status);
  const bad = ["failed", "nsfw", "canceled"].includes(j.status);
  const url = j.outputs[0] ?? j.resultUrl;
  async function cancel() {
    try {
      await api(`/api/studio/jobs/${j.id}`, { method: "DELETE" });
      toast("Cancelled");
      onChange();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't cancel", "error");
    }
  }
  return (
    <motion.li layout initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} className="overflow-hidden rounded-3xl border border-line bg-white">
      <div className={cn("relative aspect-[4/3] bg-sand", running && "studio-shimmer")}>
        {j.status === "saved" && url ? (
          j.kind === "VIDEO" ? (
            <video src={url} controls playsInline preload="metadata" className="size-full bg-black object-contain" />
          ) : j.outputs.length > 1 ? (
            <div className="grid size-full grid-cols-2 gap-0.5">{j.outputs.map((u) => <Img key={u} src={u} alt="" className="size-full object-cover" />)}</div>
          ) : (
            <Img src={url} alt={j.prompt} className="size-full object-cover" />
          )
        ) : (
          <div className="grid size-full place-items-center p-6 text-center">
            {running ? (
              <span className="flex flex-col items-center gap-2 text-sm font-semibold text-ink-2">
                <Loader2 className="size-6 animate-spin text-brand" /> {STATUS[j.status]}
                {j.kind === "VIDEO" && <span className="text-xs font-normal text-muted">Videos take one to three minutes</span>}
              </span>
            ) : (
              <span className="flex flex-col items-center gap-2 text-sm text-muted"><Ban className="size-6" />{j.error ?? STATUS[j.status]}</span>
            )}
          </div>
        )}
      </div>
      <div className="p-4">
        <p className="line-clamp-2 text-sm">{j.prompt}</p>
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
          <span>
            <span className={cn("mr-2 rounded-full px-2 py-0.5 font-semibold", j.status === "saved" ? "bg-ok/10 text-ok" : bad ? "bg-red-50 text-bad" : "bg-brand-soft text-brand-dark")}>{STATUS[j.status] ?? j.status}</span>
            {timeAgo(new Date(j.createdAt))}{j.costMicros != null && !bad && <>, {formatUsd(j.costMicros)}</>}
          </span>
          <span className="flex gap-1">
            {j.status === "queued" && <button onClick={cancel} className="rounded-full p-1.5 hover:bg-sand" aria-label="Cancel this job" title="Cancel"><X className="size-4" /></button>}
            {j.status === "saved" && url && (
              <button onClick={() => navigator.clipboard.writeText(new URL(url, location.origin).toString()).then(() => toast("Link copied"))} className="rounded-full p-1.5 hover:bg-sand" aria-label="Copy link" title="Copy link"><Copy className="size-4" /></button>
            )}
          </span>
        </div>
        {j.status === "completed" && j.error && <p className="mt-2 text-xs text-warn">{j.error}</p>}
      </div>
    </motion.li>
  );
}
