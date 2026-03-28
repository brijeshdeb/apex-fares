import Link from "next/link";
import { Plane, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-primary/10 animate-pulse" />
          <Plane className="h-12 w-12 text-primary" />
        </div>

        <div className="space-y-2">
          <p className="text-7xl font-black tracking-tighter text-primary">
            404
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            Flight not found
          </h1>
          <p className="text-muted-foreground">
            This destination doesn&apos;t exist on our radar. Let&apos;s get
            you back on track.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link href="/">
            <Home className="h-4 w-4" />
            Back to home
          </Link>
        </Button>
      </div>
    </div>
  );
}
