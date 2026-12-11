"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { Button, Card, Input } from "@/components/ui";
import { useToast } from "@/components/toast";

type Cat = { id: string; name: string; count: number };

export function CategoryManager({ initial, limit }: { initial: Cat[]; limit: number | null }) {
  const [cats, setCats] = useState(initial);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { category } = await api<{ category: { id: string; name: string } }>("/api/categories", { body: { name } });
      setCats((c) => [...c, { id: category.id, name: category.name, count: 0 }]);
      setName("");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function rename(id: string) {
    try {
      await api(`/api/categories/${id}`, { method: "PATCH", body: { name: editName } });
      setCats((c) => c.map((x) => (x.id === id ? { ...x, name: editName } : x)));
      setEditing(null);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function remove(c: Cat) {
    if (!confirm(`Delete "${c.name}"? Its ${c.count} product(s) stay, just without a category.`)) return;
    await api(`/api/categories/${c.id}`, { method: "DELETE" });
    setCats((x) => x.filter((y) => y.id !== c.id));
    router.refresh();
  }

  async function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= cats.length) return;
    const next = [...cats];
    [next[i], next[j]] = [next[j], next[i]];
    setCats(next);
    await Promise.all(next.map((c, position) => api(`/api/categories/${c.id}`, { method: "PATCH", body: { position } })));
  }

  const full = limit !== null && cats.length >= limit;

  return (
    <Card>
      <form onSubmit={add} className="flex gap-2 border-b border-line p-4">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={full ? "Upgrade for more categories" : "New category, e.g. Earrings"} disabled={full} maxLength={50} />
        <Button type="submit" loading={busy} disabled={full || !name.trim()}>Add</Button>
      </form>
      {cats.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">No categories yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {cats.map((c, i) => (
            <li key={c.id} className="flex items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
              <div className="flex flex-col">
                <button onClick={() => move(i, -1)} className="rounded-md p-1.5 text-muted hover:bg-sand hover:text-ink disabled:opacity-30" disabled={i === 0} aria-label="Move up"><ArrowUp className="size-3.5" /></button>
                <button onClick={() => move(i, 1)} className="rounded-md p-1.5 text-muted hover:bg-sand hover:text-ink disabled:opacity-30" disabled={i === cats.length - 1} aria-label="Move down"><ArrowDown className="size-3.5" /></button>
              </div>
              {editing === c.id ? (
                <>
                  <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-9" autoFocus />
                  <button onClick={() => rename(c.id)} className="rounded-lg p-2 text-ok hover:bg-sand" aria-label="Save"><Check className="size-4" /></button>
                </>
              ) : (
                <>
                  <span className="flex-1 font-medium">{c.name}</span>
                  <span className="text-sm text-muted">{c.count} products</span>
                  <button onClick={() => { setEditing(c.id); setEditName(c.name); }} className="rounded-lg p-2 text-muted hover:bg-sand" aria-label="Rename"><Pencil className="size-4" /></button>
                  <button onClick={() => remove(c)} className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-bad" aria-label="Delete"><Trash2 className="size-4" /></button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
