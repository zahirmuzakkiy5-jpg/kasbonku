export default function AppLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat halaman">
      <div className="space-y-2">
        <div className="h-3 w-24 animate-pulse rounded-full bg-stone-200" />
        <div className="h-8 w-64 animate-pulse rounded-lg bg-stone-200" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-stone-200" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-2xl bg-stone-200/70" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-stone-200/70" />
      <div className="h-56 animate-pulse rounded-2xl bg-stone-200/70" />
    </div>
  );
}
