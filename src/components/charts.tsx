import { compactINR, formatINR } from "@/lib/money";

/** Single-series daily bar chart. Server-rendered SVG with native tooltips. */
export function RevenueBars({ data, height = 180 }: { data: { date: string; revenue: number; orders: number }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const w = 100 / data.length;
  const ticks = [max, max / 2, 0];
  const labelEvery = Math.ceil(data.length / 6);
  return (
    <div className="flex gap-2">
      <div className="flex flex-col justify-between pb-5 text-right text-[10px] tabular-nums text-muted" style={{ height }}>
        {ticks.map((t, i) => <span key={i}>{compactINR(t)}</span>)}
      </div>
      <div className="flex-1">
        <svg viewBox={`0 0 100 ${height - 20}`} preserveAspectRatio="none" className="w-full" style={{ height: height - 20 }} role="img" aria-label="Daily revenue">
          {[0, 0.5, 1].map((f) => (
            <line key={f} x1="0" x2="100" y1={(height - 20) * f} y2={(height - 20) * f} className="stroke-line" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          ))}
          {data.map((d, i) => {
            const h = (d.revenue / max) * (height - 24);
            return (
              <rect key={d.date} className="chart-bar fill-brand" style={{ animationDelay: `${i * 18}ms` }} x={i * w + w * 0.18} width={w * 0.64} y={height - 20 - h} height={Math.max(h, d.revenue ? 1 : 0)} rx="0.6">
                <title>{`${new Date(d.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}: ${formatINR(d.revenue)} · ${d.orders} order${d.orders === 1 ? "" : "s"}`}</title>
              </rect>
            );
          })}
        </svg>
        <div className="relative mt-1 h-4 text-[10px] text-muted">
          {data.map((d, i) =>
            i % labelEvery === 0 ? (
              <span key={d.date} className="absolute -translate-x-1/2" style={{ left: `${(i + 0.5) * w}%` }}>
                {new Date(d.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </span>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = Math.max(1, steps[0]?.value ?? 1, ...steps.map((s) => s.value));
  return (
    <div className="space-y-2.5">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].value : null;
        const rate = prev ? Math.round((s.value / prev) * 100) : null;
        return (
          <div key={s.label}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-medium text-ink-2">{s.label}</span>
              <span className="tabular-nums text-muted">
                {s.value.toLocaleString("en-IN")}
                {rate !== null && <span className="ml-1.5 text-ink-2">{rate}%</span>}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-sand">
              <div className="chart-fill h-full rounded-full bg-night" style={{ width: `${(s.value / max) * 100}%`, animationDelay: `${i * 90}ms` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ShareBars({ rows, format = "inr" }: { rows: { name: string; value: number }[]; format?: "inr" | "count" }) {
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.name}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-medium text-ink-2">{r.name}</span>
            <span className="tabular-nums text-muted">
              {format === "inr" ? formatINR(r.value) : r.value} · {Math.round((r.value / total) * 100)}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sand">
            <div className="chart-fill h-full rounded-full bg-brand" style={{ width: `${(r.value / total) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
