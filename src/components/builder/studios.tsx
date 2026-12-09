"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Loader2, Pipette, Save, Trash2, Wand2 } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";
import type { MotionPreset, Theme } from "@/lib/theme/schema";
import { MOTION_PRESETS } from "@/lib/theme/schema";
import { BODY_FONTS, HEADING_FONTS, bodyFont, fontSamplerHref, googleFontsHref, headingFont, weightRange } from "@/lib/theme/fonts";
import {
  PRESET_PALETTES, contrastReport, fixContrast, grade, hexToHsl, hexToRgb, hslToHex, isHex, onColor, rgbToHex, shadeGrid, type Palette,
} from "@/lib/theme/color";
import { ColorField, Label, Segmented, Toggle } from "./fields";

type Update = (fn: (t: Theme) => Theme, coalesceKey?: string) => void;
type Role = keyof Palette;

const ROLES: [Role, string, string][] = [
  ["primary", "Primary", "Buttons, prices, highlights"],
  ["accent", "Accent", "Footer, bars, promo blocks"],
  ["background", "Background", "The page behind everything"],
  ["surface", "Surface", "Cards and image backdrops"],
  ["text", "Text", "Headings and body copy"],
];

const pick = (c: Theme["colors"]): Palette => ({ primary: c.primary, accent: c.accent, background: c.background, surface: c.surface, text: c.text });
const samePalette = (a: Palette, b: Palette) => ROLES.every(([r]) => a[r].toUpperCase() === b[r].toUpperCase());

function Dots({ c }: { c: Palette }) {
  return (
    <span className="flex -space-x-1.5">
      {[c.background, c.surface, c.primary, c.accent, c.text].map((x, i) => (
        <span key={i} className="size-4 rounded-full ring-2 ring-white" style={{ background: x }} />
      ))}
    </span>
  );
}

/* ───────────────────────── colour ───────────────────────── */

function ColorEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [mode, setMode] = useState<"hex" | "rgb" | "hsl">("hex");
  const grid = useMemo(shadeGrid, []);
  const rgb = hexToRgb(value);
  const hsl = hexToHsl(value);
  const num = (min: number, max: number, v: number, set: (n: number) => void, label: string) => (
    <label className="flex-1">
      <span className="block text-[10px] font-semibold text-muted">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={v}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) set(Math.min(max, Math.max(min, Math.round(n))));
        }}
        className="h-8 w-full rounded-lg border border-line bg-white px-2 text-xs tabular-nums outline-none focus:border-brand"
      />
    </label>
  );
  const [hexText, setHexText] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setHexText(value);
  }
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-paper p-3">
      <div className="flex items-center gap-2">
        <span className="relative size-10 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/10" style={{ background: value }}>
          <input type="color" value={value.toLowerCase()} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 size-full cursor-pointer opacity-0" aria-label="Open colour picker" />
          <Pipette className="absolute right-1 bottom-1 size-3" style={{ color: onColor(value) }} aria-hidden />
        </span>
        <div className="flex-1"><Segmented label="Colour format" value={mode} onChange={(v) => setMode(v as typeof mode)} options={[["hex", "HEX"], ["rgb", "RGB"], ["hsl", "HSL"]]} /></div>
      </div>
      {mode === "hex" && (
        <input
          value={hexText}
          maxLength={7}
          aria-label="Hex value"
          onChange={(e) => {
            const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
            setHexText(v);
            if (isHex(v)) onChange(v.toUpperCase());
          }}
          className="h-9 w-full rounded-lg border border-line bg-white px-3 font-mono text-sm uppercase outline-none focus:border-brand"
        />
      )}
      {mode === "rgb" && (
        <div className="flex gap-2">
          {num(0, 255, rgb.r, (r) => onChange(rgbToHex({ ...rgb, r })), "Red")}
          {num(0, 255, rgb.g, (g) => onChange(rgbToHex({ ...rgb, g })), "Green")}
          {num(0, 255, rgb.b, (b) => onChange(rgbToHex({ ...rgb, b })), "Blue")}
        </div>
      )}
      {mode === "hsl" && (
        <div className="space-y-2">
          <div className="flex gap-2">
            {num(0, 360, hsl.h, (h) => onChange(hslToHex({ ...hsl, h })), "Hue")}
            {num(0, 100, hsl.s, (s) => onChange(hslToHex({ ...hsl, s })), "Saturation")}
            {num(0, 100, hsl.l, (l) => onChange(hslToHex({ ...hsl, l })), "Lightness")}
          </div>
          <input
            type="range"
            min={0}
            max={360}
            value={hsl.h}
            onChange={(e) => onChange(hslToHex({ ...hsl, h: Number(e.target.value) }))}
            aria-label="Hue"
            className="h-3 w-full cursor-pointer appearance-none rounded-full"
            style={{ background: `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((h) => hslToHex({ h, s: Math.max(hsl.s, 40), l: 50 })).join(",")})` }}
          />
        </div>
      )}
      <div role="listbox" aria-label="Shades" className="grid grid-cols-[repeat(9,minmax(0,1fr))] gap-0.5 overflow-hidden rounded-lg">
        {[...grid.rows, grid.neutrals].flat().map((c) => (
          <button
            key={c}
            role="option"
            aria-selected={c === value}
            aria-label={c}
            title={c}
            onClick={() => onChange(c)}
            className={cn("aspect-square transition hover:z-10 hover:scale-125 hover:rounded-sm", c === value && "z-10 scale-125 rounded-sm ring-2 ring-ink")}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}

export function ColorStudio({ theme, update, logoUrl }: { theme: Theme; update: Update; logoUrl: string | null }) {
  const toast = useToast();
  const [open, setOpen] = useState<Role | null>(null);
  const [logo, setLogo] = useState<{ swatches: string[]; palette: Palette | null } | null>(null);
  const [sampling, setSampling] = useState(false);
  const [name, setName] = useState("");
  const current = pick(theme.colors);
  const setRole = (r: Role) => (v: string) => update((t) => ({ ...t, colors: { ...t.colors, [r]: v } }), `color.${r}`);
  const apply = (p: Palette) => update((t) => ({ ...t, colors: { ...t.colors, ...p } }));
  const report = contrastReport(current);

  async function sampleLogo() {
    setSampling(true);
    try {
      setLogo(await api<{ swatches: string[]; palette: Palette | null }>("/api/storefront/logo-colors", { body: {} }));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't read your logo", "error");
    } finally {
      setSampling(false);
    }
  }

  function fix(key: string) {
    const c = current;
    if (key === "text") return setRole("text")(fixContrast(c.text, c.background, 4.5));
    if (key === "surface") return setRole("surface")(fixContrast(c.surface, c.text, 4.5));
    if (key === "primary") return setRole("primary")(fixContrast(c.primary, onColor(c.primary), 4.5));
    if (key === "accent") return setRole("accent")(fixContrast(c.accent, onColor(c.accent), 4.5));
    if (key === "link") return setRole("primary")(fixContrast(c.primary, c.background, 3));
  }

  return (
    <div className="space-y-5">
      <div>
        <Label hint="One tap sets all five colours. You can fine-tune each one below.">Palettes</Label>
        <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
          {PRESET_PALETTES.map((p) => {
            const on = samePalette(p.c, current);
            return (
              <button key={p.name} onClick={() => apply(p.c)} aria-pressed={on} className={cn("flex items-center gap-2 rounded-xl border bg-white px-2 py-1.5 text-left text-xs font-medium transition", on ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-ink/30")}>
                <Dots c={p.c} />
                <span className="truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[13px] font-semibold">Match my logo</div>
            <div className="text-xs text-muted">{logoUrl ? "Pulls the main colours out of your logo." : "Add a logo in Settings to use this."}</div>
          </div>
          <button onClick={sampleLogo} disabled={!logoUrl || sampling} className="flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">
            {sampling ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />} Sample
          </button>
        </div>
        {logo && (
          <div className="mt-3 space-y-2">
            <div className="flex gap-1.5">
              {logo.swatches.map((c) => (
                <button key={c} title={`Use ${c} as primary`} onClick={() => setRole("primary")(c)} className="h-7 flex-1 rounded-lg ring-1 ring-black/10 transition hover:scale-105" style={{ background: c }} aria-label={`Use ${c} as primary colour`} />
              ))}
            </div>
            {logo.palette && (
              <button onClick={() => apply(logo.palette!)} className="flex w-full items-center justify-between rounded-xl bg-sand px-3 py-2 text-xs font-semibold hover:bg-line">
                <span>Use the suggested palette</span>
                <Dots c={logo.palette} />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>Your colours</Label>
        {ROLES.map(([r, label, hint]) => (
          <div key={r}>
            <button onClick={() => setOpen(open === r ? null : r)} aria-expanded={open === r} className="flex w-full items-center gap-3 rounded-xl border border-line bg-white p-1.5 pr-3 text-left hover:border-ink/30">
              <span className="size-8 shrink-0 rounded-lg ring-1 ring-black/10" style={{ background: current[r] }} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink-2">{label}</span>
                <span className="block truncate text-[11px] text-muted">{hint}</span>
              </span>
              <span className="font-mono text-xs text-muted">{current[r]}</span>
              <ChevronDown className={cn("size-4 text-muted transition", open === r && "rotate-180")} />
            </button>
            <AnimatePresence initial={false}>
              {open === r && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="pt-1.5"><ColorEditor value={current[r]} onChange={setRole(r)} /></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <div>
        <Label hint="Shoppers need enough contrast to read prices and buttons, especially outdoors on a phone.">Readability</Label>
        <ul className="space-y-1.5">
          {report.map((r) => {
            const g = grade(r.ratio);
            const pass = r.ratio >= r.min;
            return (
              <li key={r.key} className="flex items-center gap-2 rounded-xl border border-line bg-white px-2.5 py-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-md text-[11px] font-bold" style={{ background: r.bg, color: r.fg }}>Aa</span>
                <span className="min-w-0 flex-1 text-xs">
                  <span className="block font-medium">{r.label}</span>
                  <span className="text-muted tabular-nums">{r.ratio.toFixed(1)}:1</span>
                </span>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", pass ? "bg-emerald-50 text-ok" : "bg-red-50 text-bad")}>{pass ? g : "Too faint"}</span>
                {!pass && <button onClick={() => fix(r.key)} className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white">Fix</button>}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-3">
        <Toggle
          label="Gradient buttons"
          hint="Blends two colours across buttons and primary-coloured blocks."
          checked={theme.colors.gradient.enabled}
          onChange={(v) => update((t) => ({ ...t, colors: { ...t.colors, gradient: { ...t.colors.gradient, enabled: v, ...(v && !t.colors.gradient.enabled ? { from: t.colors.primary, to: hslToHex({ ...hexToHsl(t.colors.primary), h: (hexToHsl(t.colors.primary).h + 35) % 360 }) } : {}) } } }))}
        />
        {theme.colors.gradient.enabled && (
          <div className="space-y-2">
            <div className="h-10 rounded-xl" style={{ background: `linear-gradient(${theme.colors.gradient.angle}deg, ${theme.colors.gradient.from}, ${theme.colors.gradient.to})` }} />
            <ColorField label="From" value={theme.colors.gradient.from} onChange={(v) => update((t) => ({ ...t, colors: { ...t.colors, gradient: { ...t.colors.gradient, from: v } } }), "grad.from")} />
            <ColorField label="To" value={theme.colors.gradient.to} onChange={(v) => update((t) => ({ ...t, colors: { ...t.colors, gradient: { ...t.colors.gradient, to: v } } }), "grad.to")} />
            <label className="block">
              <span className="flex justify-between text-xs font-semibold text-ink-2"><span>Angle</span><span className="tabular-nums text-muted">{theme.colors.gradient.angle}°</span></span>
              <input type="range" min={0} max={360} step={5} value={theme.colors.gradient.angle} onChange={(e) => update((t) => ({ ...t, colors: { ...t.colors, gradient: { ...t.colors.gradient, angle: Number(e.target.value) } } }), "grad.angle")} className="w-full accent-[var(--color-brand)]" />
            </label>
            {contrastReport({ ...current, primary: theme.colors.gradient.from }).find((r) => r.key === "primary")!.ratio < 4.5 && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-warn">Button text is hard to read on the start colour. Pick a deeper “From” colour.</p>
            )}
          </div>
        )}
      </div>

      <div>
        <Label hint="Keep palettes you like and switch back any time. Up to 12.">Saved palettes</Label>
        {theme.palettes.length > 0 && (
          <ul className="mb-2 space-y-1.5">
            {theme.palettes.map((p, i) => (
              <li key={i} className="flex items-center gap-2 rounded-xl border border-line bg-white px-2 py-1.5">
                <button onClick={() => apply(p)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium">
                  <Dots c={p} />
                  <span className="truncate">{p.name}</span>
                  {samePalette(p, current) && <Check className="size-3.5 text-ok" />}
                </button>
                <button onClick={() => update((t) => ({ ...t, palettes: t.palettes.filter((_, j) => j !== i) }))} className="rounded-full p-1 text-muted hover:text-bad" aria-label={`Delete ${p.name}`}><Trash2 className="size-3.5" /></button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (theme.palettes.length >= 12) return toast("You can keep 12 palettes. Delete one first.", "error");
            update((t) => ({ ...t, palettes: [...t.palettes, { name: name.trim() || `Palette ${t.palettes.length + 1}`, ...current }] }));
            setName("");
            toast("Palette saved");
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Name this palette" className="h-9 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand" />
          <button type="submit" className="flex items-center gap-1 rounded-xl bg-ink px-3 text-xs font-semibold text-white"><Save className="size-3.5" /> Save</button>
        </form>
      </div>
    </div>
  );
}

/* ───────────────────────── typography ───────────────────────── */

export function TypeStudio({ theme, update }: { theme: Theme; update: Update }) {
  const f = theme.fonts;
  const set = <K extends keyof Theme["fonts"]>(k: K, v: Theme["fonts"][K]) => update((t) => ({ ...t, fonts: { ...t.fonts, [k]: v } }));
  const h = headingFont(f.heading);
  const b = bodyFont(f.body);
  const w = weightRange(h);
  const zoom = { sm: 0.9, md: 1, lg: 1.12, xl: 1.25 }[f.headingSize];
  const track = { tight: "-0.02em", normal: "0em", wide: "0.06em" }[f.headingTracking];
  const lead = { snug: 1.45, normal: 1.6, relaxed: 1.8 }[f.bodyLeading];
  return (
    <div className="space-y-5">
      <link rel="stylesheet" href={fontSamplerHref()} />
      <link rel="stylesheet" href={googleFontsHref(f.heading, f.body)} />
      <div className="overflow-hidden rounded-2xl border border-line p-4" style={{ background: theme.colors.background, color: theme.colors.text }}>
        <div
          className="leading-[1.05]"
          style={{ fontFamily: `"${h.family}", ${h.fallback}`, fontWeight: f.headingWeight === "light" ? w.light : w.heavy, letterSpacing: f.headingCase === "upper" && f.headingTracking === "tight" ? "0.02em" : track, textTransform: f.headingCase === "upper" ? "uppercase" : "none", fontSize: `${1.7 * zoom}rem` }}
        >
          New season, made by hand
        </div>
        <p className="mt-2 text-sm" style={{ fontFamily: `"${b.family}", ${b.fallback}`, lineHeight: lead }}>
          Small-batch pieces, packed with care and shipped across India in 3 to 7 days.
        </p>
        <span
          className="mt-3 inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold"
          style={{ background: theme.colors.primary, color: onColor(theme.colors.primary), fontFamily: f.buttonFont === "heading" ? `"${h.family}", ${h.fallback}` : `"${b.family}", ${b.fallback}`, textTransform: f.buttonCase === "upper" ? "uppercase" : "none", letterSpacing: f.buttonCase === "upper" ? "0.06em" : 0 }}
        >
          Shop now
        </span>
      </div>

      <div>
        <Label>Heading font</Label>
        <div className="grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
          {HEADING_FONTS.map((x) => (
            <button key={x.key} onClick={() => set("heading", x.key)} aria-pressed={f.heading === x.key} className={cn("rounded-xl border bg-white px-3 py-2 text-left transition", f.heading === x.key ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-ink/30")}>
              <span className="block truncate text-lg leading-tight" style={{ fontFamily: `"${x.family}", ${x.fallback}`, fontWeight: Number(x.weights.split(";").pop()) }}>{x.family}</span>
              <span className="block truncate text-[11px] text-muted">{x.label.replace(/^[^(]+\(|\)$/g, "")}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Weight</Label><Segmented label="Heading weight" value={w.light === w.heavy ? "heavy" : f.headingWeight} onChange={(v) => set("headingWeight", v as "light" | "heavy")} options={w.light === w.heavy ? [["heavy", "Regular"]] : [["light", String(w.light)], ["heavy", String(w.heavy)]]} /></div>
        <div><Label>Case</Label><Segmented label="Heading case" value={f.headingCase} onChange={(v) => set("headingCase", v as "normal" | "upper")} options={[["normal", "Aa"], ["upper", "AA"]]} /></div>
      </div>
      <div><Label>Letter spacing</Label><Segmented label="Heading letter spacing" value={f.headingTracking} onChange={(v) => set("headingTracking", v as Theme["fonts"]["headingTracking"])} options={[["tight", "Tight"], ["normal", "Normal"], ["wide", "Wide"]]} /></div>
      <div><Label>Heading size</Label><Segmented label="Heading size" value={f.headingSize} onChange={(v) => set("headingSize", v as Theme["fonts"]["headingSize"])} options={[["sm", "S"], ["md", "M"], ["lg", "L"], ["xl", "XL"]]} /></div>

      <div>
        <Label>Body font</Label>
        <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
          {BODY_FONTS.map((x) => (
            <button key={x.key} onClick={() => set("body", x.key)} aria-pressed={f.body === x.key} className={cn("rounded-xl border bg-white px-3 py-2 text-left text-sm transition", f.body === x.key ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-ink/30")} style={{ fontFamily: `"${x.family}", ${x.fallback}` }}>
              {x.label}
            </button>
          ))}
        </div>
      </div>
      <div><Label>Line height</Label><Segmented label="Body line height" value={f.bodyLeading} onChange={(v) => set("bodyLeading", v as Theme["fonts"]["bodyLeading"])} options={[["snug", "Snug"], ["normal", "Normal"], ["relaxed", "Airy"]]} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Button font</Label><Segmented label="Button font" value={f.buttonFont} onChange={(v) => set("buttonFont", v as "body" | "heading")} options={[["body", "Body"], ["heading", "Heading"]]} /></div>
        <div><Label>Button case</Label><Segmented label="Button case" value={f.buttonCase} onChange={(v) => set("buttonCase", v as "normal" | "upper")} options={[["normal", "Aa"], ["upper", "AA"]]} /></div>
      </div>
    </div>
  );
}

/* ───────────────────────── motion ───────────────────────── */

export const MOTION_LABELS: Record<MotionPreset, string> = {
  subtle: "Subtle", fade: "Fade", rise: "Rise", zoom: "Zoom", "slide-left": "Slide in left", "slide-right": "Slide in right",
  blur: "Focus", tilt: "Tilt up", curtain: "Curtain", float: "Float", none: "No motion",
};

export function MotionStudio({ theme, update }: { theme: Theme; update: Update }) {
  const m = theme.motion;
  const set = <K extends keyof Theme["motion"]>(k: K, v: Theme["motion"][K]) => update((t) => ({ ...t, motion: { ...t.motion, [k]: v } }));
  return (
    <div className="space-y-5">
      <div>
        <Label hint="How sections appear as shoppers scroll. You can change it per section too.">Entrance</Label>
        <div className="grid grid-cols-3 gap-1.5">
          {MOTION_PRESETS.map((p) => (
            <button key={p} onClick={() => set("preset", p)} aria-pressed={m.preset === p} className={cn("rounded-xl border bg-white p-2 text-left transition", m.preset === p ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-ink/30")}>
              <span className="grid h-12 place-items-center overflow-hidden rounded-lg bg-sand">
                <span data-demo={p} className="anim-demo block h-6 w-9 rounded-md bg-brand/80" />
              </span>
              <span className="mt-1.5 block truncate text-[11px] font-semibold">{MOTION_LABELS[p]}</span>
            </button>
          ))}
        </div>
      </div>
      <div><Label>Speed</Label><Segmented label="Animation speed" value={m.speed} onChange={(v) => set("speed", v as Theme["motion"]["speed"])} options={[["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]]} /></div>
      <div><Label hint="What product cards do under the pointer.">Product hover</Label><Segmented label="Product hover" value={m.hover} onChange={(v) => set("hover", v as Theme["motion"]["hover"])} options={[["lift", "Lift"], ["zoom", "Zoom"], ["glow", "Glow"], ["none", "None"]]} /></div>
      <p className="rounded-xl bg-sand px-3 py-2 text-xs text-ink-2">Shoppers whose phone is set to reduce motion always see a still store.</p>
    </div>
  );
}
