/** Product page placeholder: gallery on the left (top on phones), buy box beside it. */
export default function ProductLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto grid max-w-6xl gap-8 px-5 py-6 sm:px-6 md:grid-cols-2 md:py-10">
      <div className="skeleton aspect-square w-full !rounded-2xl" />
      <div>
        <div className="skeleton h-4 w-24" />
        <div className="skeleton mt-4 h-9 w-4/5" />
        <div className="skeleton mt-4 h-7 w-32" />
        <div className="mt-8 flex gap-2">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-11 w-14 !rounded-full" />)}
        </div>
        <div className="skeleton mt-8 h-13 w-full !rounded-full" />
        <div className="mt-8 space-y-2">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-4" style={{ width: `${92 - i * 12}%` }} />)}
        </div>
      </div>
    </div>
  );
}
