"use client";

import { GST_RATES } from "@/lib/gst";
import { formatRate } from "@/lib/pricing";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, ImagePlus, Plus, Sparkles, Trash2, X } from "lucide-react";
import { api, rupeesToPaise, uploadImage } from "@/lib/client";
import { Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

type VariantRow = { id?: string; name: string; price: string; stock: string; sku: string };
type ProductData = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  sku: string | null;
  stock: number;
  trackStock: boolean;
  lowStockThreshold: number;
  weightGrams: number;
  taxRate?: number | null;
  hsnCode?: string | null;
  status: "ACTIVE" | "DRAFT";
  featured: boolean;
  categoryId: string | null;
  optionName: string | null;
  images: string[];
  variants: { id: string; name: string; price: number | null; stock: number; sku: string | null }[];
};

const r = (p: number | null | undefined) => (p == null ? "" : String(p / 100));

export function ProductForm({
  product,
  categories,
  maxPhotos,
  aiEnabled,
  storeSlug,
  tax,
}: {
  product?: ProductData;
  categories: { id: string; name: string }[];
  maxPhotos: number;
  aiEnabled: boolean;
  storeSlug?: string;
  /** Shown only when the store has GST switched on. */
  tax?: { enabled: boolean; defaultRate: number };
}) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [notes, setNotes] = useState("");
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [price, setPrice] = useState(r(product?.price));
  const [compareAt, setCompareAt] = useState(r(product?.compareAtPrice));
  const [cost, setCost] = useState(r(product?.costPrice));
  const [stock, setStock] = useState(String(product?.stock ?? 10));
  const [trackStock, setTrackStock] = useState(product?.trackStock ?? true);
  const [lowAt, setLowAt] = useState(String(product?.lowStockThreshold ?? 3));
  const [weight, setWeight] = useState(String(product?.weightGrams ?? 250));
  const [sku, setSku] = useState(product?.sku ?? "");
  const [taxRate, setTaxRate] = useState(product?.taxRate == null ? "" : String(product.taxRate));
  const [hsn, setHsn] = useState(product?.hsnCode ?? "");
  const [status, setStatus] = useState<"ACTIVE" | "DRAFT">(product?.status ?? "ACTIVE");
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [hasOptions, setHasOptions] = useState((product?.variants.length ?? 0) > 0);
  const [optionName, setOptionName] = useState(product?.optionName ?? "Size");
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.length
      ? product.variants.map((v) => ({ id: v.id, name: v.name, price: r(v.price), stock: String(v.stock), sku: v.sku ?? "" }))
      : [
          { name: "S", price: "", stock: "5", sku: "" },
          { name: "M", price: "", stock: "5", sku: "" },
        ],
  );

  async function onFiles(files: FileList | null) {
    if (!files) return;
    const room = maxPhotos - images.length;
    const list = Array.from(files).slice(0, room);
    if (files.length > room) toast(`Your plan allows ${maxPhotos} photos per product.`, "error");
    setUploading((u) => u + list.length);
    for (const f of list) {
      try {
        const url = await uploadImage(f);
        setImages((imgs) => [...imgs, url]);
      } catch (e) {
        toast((e as Error).message, "error");
      } finally {
        setUploading((u) => u - 1);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function move(i: number, d: -1 | 1) {
    setImages((imgs) => {
      const next = [...imgs];
      const j = i + d;
      if (j < 0 || j >= next.length) return imgs;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function writeWithAI() {
    if (name.trim().length < 2) return toast("Enter the product name first", "error");
    setWriting(true);
    try {
      const res = await api<{ description: string; remaining: number }>("/api/ai/describe", {
        body: { name, keywords: notes, category: categories.find((c) => c.id === categoryId)?.name },
      });
      setDescription(res.description);
      toast(`Description written · ${res.remaining} AI uses left this month`);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setWriting(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const p = rupeesToPaise(price);
    if (!p) return setError("Enter a price.");
    const body = {
      name,
      description: description || null,
      price: p,
      compareAtPrice: rupeesToPaise(compareAt),
      costPrice: rupeesToPaise(cost),
      sku: sku || null,
      stock: Number(stock) || 0,
      trackStock,
      lowStockThreshold: Number(lowAt) || 0,
      weightGrams: Number(weight) || 0,
      ...(tax?.enabled ? { taxRate: taxRate === "" ? null : Number(taxRate), hsnCode: hsn || null } : {}),
      status,
      featured,
      categoryId: categoryId || null,
      images,
      optionName: hasOptions ? optionName : null,
      variants: hasOptions
        ? variants
            .filter((v) => v.name.trim())
            .map((v) => ({ id: v.id, name: v.name.trim(), price: rupeesToPaise(v.price), stock: Number(v.stock) || 0, sku: v.sku || null }))
        : [],
    };
    setSaving(true);
    try {
      if (product) {
        await api(`/api/products/${product.id}`, { method: "PUT", body });
        toast("Product saved");
        router.refresh();
      } else {
        await api("/api/products", { body });
        toast("Product added to your store");
        router.push("/dashboard/products");
        router.refresh();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const margin = (() => {
    const p = Number(price), c = Number(cost);
    if (!p || !c) return null;
    return Math.round(((p - c) / p) * 100);
  })();

  return (
    <form onSubmit={save}>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/dashboard/products" className="rounded-full p-2 hover:bg-sand" aria-label="Back"><ArrowLeft className="size-5" /></Link>
        <h1 className="h-display text-3xl">{product ? "Edit product" : "Add a product"}</h1>
        <div className="ml-auto flex gap-2">
          {product && storeSlug && (
            <a href={`/s/${storeSlug}/p/${product.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold">
              View in store
            </a>
          )}
          <Button type="submit" variant="brand" loading={saving} disabled={uploading > 0}>
            {product ? "Save changes" : "Add product"}
          </Button>
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-bad">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Details" />
            <div className="space-y-4 p-5">
              <Field label="Product name">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Handwoven cotton saree" required maxLength={120} />
              </Field>
              <Field label="Description" hint="Material, size, care, what's in the box.">
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={6} maxLength={5000} />
              </Field>
              {aiEnabled && (
                <div className="flex flex-col gap-2 rounded-xl bg-night-soft p-3 sm:flex-row sm:items-center">
                  <Sparkles className="size-4 shrink-0 text-night" />
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Notes for AI: pure cotton, 6.3 m, zari border…"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-night/50"
                    maxLength={300}
                  />
                  <Button type="button" size="sm" variant="primary" onClick={writeWithAI} loading={writing}>Write with AI</Button>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Photos" description={`Up to ${maxPhotos}. The first photo is the cover.`} />
            <div className="grid grid-cols-3 gap-3 p-5 sm:grid-cols-4">
              {images.map((src, i) => (
                <div key={src + i} className={cn("group relative aspect-square overflow-hidden rounded-xl bg-sand", i === 0 && "ring-2 ring-brand")}>
                  <img src={src} alt="" className="size-full object-cover" />
                  <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-0 transition group-hover:opacity-100">
                    <button type="button" onClick={() => move(i, -1)} className="rounded-full bg-white/90 p-1" aria-label="Move left"><ChevronLeft className="size-3.5" /></button>
                    <button type="button" onClick={() => move(i, 1)} className="rounded-full bg-white/90 p-1" aria-label="Move right"><ChevronRight className="size-3.5" /></button>
                  </div>
                  <button type="button" onClick={() => setImages((imgs) => imgs.filter((_, j) => j !== i))} className="absolute top-1 right-1 rounded-full bg-white/90 p-1" aria-label="Remove photo">
                    <X className="size-3.5" />
                  </button>
                  {i === 0 && <span className="absolute top-1 left-1 rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">Cover</span>}
                </div>
              ))}
              {Array.from({ length: uploading }).map((_, i) => (
                <div key={`u${i}`} className="aspect-square animate-pulse rounded-xl bg-sand" />
              ))}
              {images.length + uploading < maxPhotos && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-xs font-medium text-muted hover:border-ink/30 hover:text-ink"
                >
                  <ImagePlus className="size-5" /> Add photo
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple hidden onChange={(e) => onFiles(e.target.files)} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Options"
              description="Sizes, colours or weights with their own stock."
              action={
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={hasOptions} onChange={(e) => setHasOptions(e.target.checked)} className="size-4 accent-brand" />
                  Has options
                </label>
              }
            />
            {hasOptions && (
              <div className="space-y-3 p-5">
                <Field label="Option name" className="max-w-xs">
                  <Input value={optionName} onChange={(e) => setOptionName(e.target.value)} placeholder="Size" maxLength={30} />
                </Field>
                <div className="grid grid-cols-[1.3fr_1fr_0.8fr_auto] gap-2 text-xs font-semibold text-muted">
                  <span>Value</span><span>Price (blank = same)</span><span>Stock</span><span />
                </div>
                {variants.map((v, i) => (
                  <div key={i} className="grid grid-cols-[1.3fr_1fr_0.8fr_auto] gap-2">
                    <Input value={v.name} onChange={(e) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="M" />
                    <Input value={v.price} inputMode="decimal" onChange={(e) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} placeholder="₹" />
                    <Input value={v.stock} inputMode="numeric" onChange={(e) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} />
                    <button type="button" onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))} className="rounded-lg p-2 text-muted hover:text-bad" aria-label="Remove option">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
                <Button type="button" variant="secondary" size="sm" onClick={() => setVariants((vs) => [...vs, { name: "", price: "", stock: "0", sku: "" }])}>
                  <Plus className="size-4" /> Add value
                </Button>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Visibility" />
            <div className="space-y-4 p-5">
              <Field label="Status">
                <Select value={status} onChange={(e) => setStatus(e.target.value as "ACTIVE" | "DRAFT")}>
                  <option value="ACTIVE">Live — buyers can see it</option>
                  <option value="DRAFT">Hidden — only you can see it</option>
                </Select>
              </Field>
              <Field label="Category" hint={categories.length === 0 ? <Link className="underline" href="/dashboard/categories">Create a category</Link> : undefined}>
                <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">No category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="size-4 accent-brand" />
                Feature on the store home page
              </label>
            </div>
          </Card>

          <Card>
            <CardHeader title="Pricing" />
            <div className="grid grid-cols-2 gap-4 p-5">
              <Field label="Price (₹)" className="col-span-2">
                <Input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="999" required />
              </Field>
              <Field label="MRP / was (₹)" hint="Shows a strike-through">
                <Input value={compareAt} onChange={(e) => setCompareAt(e.target.value)} inputMode="decimal" placeholder="1299" />
              </Field>
              <Field label="Your cost (₹)" hint={margin !== null ? `${margin}% margin` : "Private"}>
                <Input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Inventory & shipping" />
            <div className="grid grid-cols-2 gap-4 p-5">
              <label className="col-span-2 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={trackStock} onChange={(e) => setTrackStock(e.target.checked)} className="size-4 accent-brand" />
                Track stock (stop orders when sold out)
              </label>
              {!hasOptions && (
                <Field label="In stock">
                  <Input value={stock} onChange={(e) => setStock(e.target.value)} inputMode="numeric" disabled={!trackStock} />
                </Field>
              )}
              <Field label="Alert me at">
                <Input value={lowAt} onChange={(e) => setLowAt(e.target.value)} inputMode="numeric" disabled={!trackStock} />
              </Field>
              <Field label="Weight (grams)" hint="For weight-based shipping">
                <Input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="numeric" />
              </Field>
              <Field label="SKU">
                <Input value={sku} onChange={(e) => setSku(e.target.value)} maxLength={60} />
              </Field>
              {tax?.enabled && (
                <>
                  <Field label="GST rate">
                    <select className="input" value={taxRate} onChange={(e) => setTaxRate(e.target.value)}>
                      <option value="">Store default ({formatRate(tax.defaultRate)})</option>
                      {GST_RATES.map((r) => <option key={r} value={r}>{formatRate(r)}</option>)}
                    </select>
                  </Field>
                  <Field label="HSN code" hint="4, 6 or 8 digits">
                    <Input value={hsn} onChange={(e) => setHsn(e.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" />
                  </Field>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
