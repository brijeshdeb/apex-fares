export default function FlightDetailLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header skeleton */}
      <div className="h-16 border-b">
        <div className="mx-auto flex h-full max-w-7xl items-center px-4">
          <div className="skeleton h-6 w-32 rounded-md" />
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Back link skeleton */}
        <div className="skeleton mb-6 h-5 w-32 rounded-md" />

        {/* Hero card skeleton */}
        <div className="skeleton mb-6 h-44 rounded-2xl" />

        {/* Segments skeleton */}
        <div className="skeleton mb-4 h-6 w-40 rounded-md" />
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-xl" />
          ))}
        </div>

        {/* Amenities skeleton */}
        <div className="skeleton mt-6 h-32 rounded-xl" />
      </div>
    </div>
  );
}
