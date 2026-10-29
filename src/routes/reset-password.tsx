import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

const MIN_LENGTH = 10;
const REQUEST_MESSAGE = "If that email belongs to the owner, a reset link is on its way.";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Holavia" },
      { name: "description", content: "Reset the Holavia owner password." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:title", content: "Reset password — Holavia" },
      { property: "og:description", content: "Reset the Holavia owner password." },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <Logo size="md" className="mb-6" />
        {recovery ? <NewPasswordForm /> : <RequestForm />}
      </div>
    </main>
  );
}

function RequestForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    // Same message regardless of outcome: never reveal whether an email exists.
    setSent(true);
    setLoading(false);
  }

  return (
    <>
      <h1 className="mb-6 text-h3 text-foreground">Reset password</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">Email</Label>
          <Input
            id="reset-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11"
          />
        </div>
        <Button type="submit" className="h-11 w-full" disabled={loading}>
          {loading ? "Sending…" : "Send reset link"}
        </Button>
        <p aria-live="polite" className="min-h-6 text-sm text-foreground">
          {sent ? REQUEST_MESSAGE : null}
        </p>
      </form>
      <Link
        to="/login"
        className="inline-flex min-h-11 items-center text-sm text-foreground underline underline-offset-4"
      >
        Back to login
      </Link>
    </>
  );
}

function NewPasswordForm() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_LENGTH) {
      setError(`Use at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) {
      setError("We couldn't update your password. The link may have expired — request a new one.");
      return;
    }
    setDone(true);
    setTimeout(() => navigate({ to: "/dashboard" }), 1500);
  }

  return (
    <>
      <h1 className="mb-6 text-h3 text-foreground">Choose a new password</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_LENGTH}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11"
          />
          <p className="text-sm text-muted-foreground">At least {MIN_LENGTH} characters.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="h-11"
          />
        </div>
        <Button type="submit" className="h-11 w-full" disabled={loading || done}>
          {loading ? "Saving…" : "Save new password"}
        </Button>
        <div aria-live="polite" className="min-h-6 text-sm">
          {done ? (
            <p className="text-foreground">Password updated. Taking you to the dashboard…</p>
          ) : error ? (
            <p className="text-destructive">{error}</p>
          ) : null}
        </div>
      </form>
    </>
  );
}
