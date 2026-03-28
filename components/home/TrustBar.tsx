import { Shield, Zap, Globe, Search } from "lucide-react";

const TRUST_ITEMS = [
  {
    icon: Globe,
    label: "100+ airlines",
    desc: "Global coverage",
  },
  {
    icon: Zap,
    label: "Real-time prices",
    desc: "Updated live",
  },
  {
    icon: Search,
    label: "Deal scoring",
    desc: "0–100 ranked",
  },
  {
    icon: Shield,
    label: "No markup",
    desc: "Direct to airline",
  },
];

export function TrustBar() {
  return (
    <div className="border-t border-b bg-background py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <item.icon className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
