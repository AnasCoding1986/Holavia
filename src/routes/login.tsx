import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { checkCurrentUserIsOwner } from "@/lib/owner-client";

const MAX_ATTEMPTS = 5;
const LOCK_SECONDS = 60;

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ denied: z.boolean().optional() }),
  head: () => ({
    meta: [
      { title: "Owner login — Holavia" },
      { name: "description", content: "Private sign-in for the Holavia owner." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:title", content: "Owner login — Holavia" },
      { property: "og:description", content: "Private sign-in for the Holavia owner." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { denied } = Route.useSearch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    denied ? "This account does not have access." : null,
  );
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    checkCurrentUserIsOwner().then((r) => {
      if (active && r.status === "owner") navigate({ to: "/dashboard" });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (!lockedUntil) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= lockedUntil) {
        setLockedUntil(null);
        setFailures(0);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const secondsLeft = lockedUntil ? Math.max(0, Math.ceil((lockedUntil - now) / 1000)) : 0;
  const locked = secondsLeft > 0;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (locked || loading) return;
    setLoading(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      const next = failures + 1;
      setFailures(next);
      setError("Email or password is incorrect.");
      if (next >= MAX_ATTEMPTS) {
        const until = Date.now() + LOCK_SECONDS * 1000;
        setNow(Date.now());
        setLockedUntil(until);
      }
      setLoading(false);
      return;
    }
    const result = await checkCurrentUserIsOwner();
    if (result.status !== "owner") {
      await supabase.auth.signOut();
      setError("This account does not have access.");
      setLoading(false);
      return;
    }
    navigate({ to: "/dashboard" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <Logo size="md" className="mb-6" />
        <h1 className="mb-6 text-h3 text-foreground">Owner login</h1>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <fieldset disabled={locked || loading} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="h-11 w-full">
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </fieldset>
          <div aria-live="polite" className="min-h-6 text-sm">
            {locked ? (
              <p className="text-destructive">
                Too many attempts. Try again in {secondsLeft} second{secondsLeft === 1 ? "" : "s"}.
              </p>
            ) : error ? (
              <p className="text-destructive">{error}</p>
            ) : null}
          </div>
        </form>
        <Link
          to="/reset-password"
          className="mt-2 inline-flex min-h-11 items-center text-sm text-foreground underline underline-offset-4"
        >
          Forgot password?
        </Link>
      </div>
    </main>
  );
}
