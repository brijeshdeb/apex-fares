import Link from "next/link";
import { Plane } from "lucide-react";

const LINKS = {
  Product: [
    { label: "Search flights", href: "/search" },
    { label: "Today's deals", href: "/deals" },
    { label: "Price alerts", href: "/alerts" },
    { label: "Saved itineraries", href: "/saved" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Careers", href: "/careers" },
    { label: "Contact", href: "/contact" },
  ],
  Legal: [
    { label: "Privacy policy", href: "/privacy" },
    { label: "Terms of service", href: "/terms" },
    { label: "Cookie policy", href: "/cookies" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 font-extrabold">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                <Plane className="h-3.5 w-3.5 text-white" />
              </div>
              <span>ApexFares</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Premium flight deals scored and ranked for the savvy traveller.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(LINKS).map(([heading, links]) => (
            <div key={heading} className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {heading}
              </p>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t pt-6">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} ApexFares. All rights reserved.
            Prices are indicative and may change. Always verify at time of
            booking.
          </p>
        </div>
      </div>
    </footer>
  );
}
