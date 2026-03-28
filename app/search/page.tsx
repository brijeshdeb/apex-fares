import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SearchForm } from "@/components/search/SearchForm";
import { SearchResults } from "@/components/results/SearchResults";
import { SearchQueryParamsSchema } from "@/lib/validation/searchSchema";
import type { SearchState } from "@/types";

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const origin = typeof params.origin === "string" ? params.origin : "";
  const destination = typeof params.destination === "string" ? params.destination : "";

  if (origin && destination) {
    return {
      title: `${origin} → ${destination} Flights`,
      description: `Find the best deals on flights from ${origin} to ${destination}.`,
    };
  }

  return { title: "Search Flights" };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;

  // Remap short URL params (origin/destination) to schema field names (originCode/destinationCode)
  // so the compact search form is pre-populated when returning to the search page.
  const remapped = {
    ...params,
    originCode: params.originCode ?? params.origin,
    destinationCode: params.destinationCode ?? params.destination,
    originLabel: params.originLabel,
    destinationLabel: params.destinationLabel,
  };

  // Parse and coerce URL query params (graceful: invalid params → defaults/empty)
  const parsed = SearchQueryParamsSchema.safeParse(remapped);
  const searchState: Partial<SearchState> = parsed.success
    ? {
        ...parsed.data,
        originLabel: typeof params.originLabel === "string" ? params.originLabel : parsed.data.originCode,
        destinationLabel: typeof params.destinationLabel === "string" ? params.destinationLabel : parsed.data.destinationCode,
      }
    : {};

  const hasSearch =
    typeof params.origin === "string" &&
    typeof params.destination === "string" &&
    typeof params.departureDate === "string";

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      {/* Compact search bar */}
      <div className="sticky top-0 z-40 border-b bg-background/95 py-3 shadow-sm backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<div className="skeleton h-12 rounded-xl" />}>
            <SearchForm compact initialValues={searchState} />
          </Suspense>
        </div>
      </div>

      {/* Results area */}
      <main className="flex-1 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {hasSearch ? (
            <Suspense
              fallback={<ResultsSkeleton />}
              key={JSON.stringify(params)}
            >
              <SearchResults searchParams={params} />
            </Suspense>
          ) : (
            <EmptySearchState />
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function EmptySearchState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <p className="text-lg font-medium">Enter your search above to find flights</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Choose your route, dates, and cabin class to get started.
      </p>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="flex gap-8">
      <aside className="hidden w-64 shrink-0 space-y-4 lg:block">
        <div className="skeleton h-8 w-3/4 rounded-md" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-28 rounded-lg" />
        ))}
      </aside>
      <div className="flex-1 space-y-4">
        <div className="skeleton h-10 rounded-lg" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton h-36 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
