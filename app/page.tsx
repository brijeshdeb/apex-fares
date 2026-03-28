import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SearchForm } from "@/components/search/SearchForm";
import { TrustBar } from "@/components/home/TrustBar";
import { FeaturedDeals } from "@/components/home/FeaturedDeals";

export const metadata: Metadata = {
  title: "ApexFares — Premium Flight Deals",
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header transparent />

      {/* Hero */}
      <section className="hero-gradient relative flex-1 overflow-hidden pb-32 pt-28">
        {/* Subtle grid overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-blue-200 backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Live pricing from global airlines
          </div>

          <h1 className="mb-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Premium fares.{" "}
            <span className="bg-gradient-to-r from-blue-300 to-violet-300 bg-clip-text text-transparent">
              Unbeatable prices.
            </span>
          </h1>

          <p className="mx-auto mb-10 max-w-2xl text-lg text-blue-100/80">
            Search First and Business class flights across hundreds of airlines.
            Our deal score surfaces the best value — instantly.
          </p>

          {/* Search card */}
          <div className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-white/[0.04] p-2 shadow-2xl backdrop-blur-md dark:bg-white/[0.03]">
            <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-white/5" />}>
              <SearchForm />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <TrustBar />

      {/* Featured deals */}
      <section className="bg-background py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-baseline justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Today&apos;s top deals
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Scored and ranked by our deal algorithm
              </p>
            </div>
          </div>
          <Suspense fallback={<FeaturedDealsSkeleton />}>
            <FeaturedDeals />
          </Suspense>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t bg-muted/30 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-12 text-center text-2xl font-bold tracking-tight">
            How ApexFares works
          </h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="flex flex-col items-center gap-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-2xl font-black text-primary">
                  {step.step}
                </div>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Search your route",
    desc: "Enter your origin, destination, dates, and cabin class. We query dozens of airlines in real-time.",
  },
  {
    step: "2",
    title: "See deal scores",
    desc: "Every result gets a 0–100 deal score weighing price, stops, duration, refundability, and more.",
  },
  {
    step: "3",
    title: "Book with confidence",
    desc: "Click through to the airline or OTA. No markup, no hidden fees — just the best price we found.",
  },
];

function FeaturedDealsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="skeleton h-48 rounded-xl" />
      ))}
    </div>
  );
}
