import { Button } from "@/components/ui/button";

const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

interface AuthActionsProps {
  transparent?: boolean;
}

export function AuthActions({ transparent = false }: AuthActionsProps) {
  const btnClass = transparent ? "border-white/30 text-white hover:bg-white/10" : "";
  const variant = transparent ? ("outline" as const) : ("default" as const);

  if (!hasClerk) {
    return (
      <Button variant={variant} size="sm" className={btnClass}>
        Sign in
      </Button>
    );
  }

  // Require inside the function so the module is only loaded when Clerk is configured.
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const { SignedIn, SignedOut, SignInButton, UserButton } = require("@clerk/nextjs") as any;

  return (
    <>
      <SignedOut>
        <SignInButton mode="modal">
          <Button variant={variant} size="sm" className={btnClass}>
            Sign in
          </Button>
        </SignInButton>
      </SignedOut>
      <SignedIn>
        <UserButton afterSignOutUrl="/" />
      </SignedIn>
    </>
  );
}
