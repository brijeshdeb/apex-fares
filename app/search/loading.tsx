export default function SearchLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header skeleton */}
      <div className="h-16 border-b bg-background">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4">
          <div className="skeleton h-6 w-32 rounded-md" />
          <div className="skeleton h-8 w-24 rounded-md" />
        </div>
      </div>

      {/* Search bar skeleton */}
      <div className="border-b bg-muted/30 py-4">
        <div className="mx-auto max-w-7xl px-4">
          <div className="skeleton h-12 rounded-xl" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          {/* Filter sidebar skeleton */}
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="space-y-4">
              <div className="skeleton h-8 rounded-md" />
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-24 rounded-lg" />
              ))}
            </div>
          </aside>

          {/* Results skeleton */}
          <div className="flex-1 space-y-4">
            <div className="skeleton h-10 rounded-lg" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-36 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
