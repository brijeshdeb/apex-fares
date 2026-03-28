import Link from "next/link";
import { Plane } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils/cn";
import { AuthActions } from "./AuthActions";

interface HeaderProps {
  transparent?: boolean;
}

export function Header({ transparent = false }: HeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-colors",
        transparent
          ? "bg-transparent text-white"
          : "border-b bg-background/95 text-foreground backdrop-blur-sm"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2 font-extrabold tracking-tight transition-opacity hover:opacity-80",
            transparent ? "text-white" : "text-foreground"
          )}
        >
          <div
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg",
              transparent ? "bg-white/15" : "bg-primary"
            )}
          >
            <Plane className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg">ApexFares</span>
        </Link>

        {/* Nav links */}
        <nav className="hidden items-center gap-6 md:flex">
          <NavLink href="/deals" transparent={transparent}>
            Deals
          </NavLink>
          <NavLink href="/search" transparent={transparent}>
            Search
          </NavLink>
          <NavLink href="/alerts" transparent={transparent}>
            Alerts
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AuthActions transparent={transparent} />
        </div>
      </div>
    </header>
  );
}

function NavLink({
  href,
  children,
  transparent,
}: {
  href: string;
  children: React.ReactNode;
  transparent: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "text-sm font-medium transition-colors",
        transparent
          ? "text-white/80 hover:text-white"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </Link>
  );
}
