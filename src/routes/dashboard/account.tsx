import { dashboardHead } from "@/lib/dashboard-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

const MIN_LENGTH = 10;

export const Route = createFileRoute("/dashboard/account")({
  head: () => dashboardHead("Account"),
  component: AccountPage,
});

function AccountPage() {
  const { ownerEmail } = Route.useRouteContext();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (next.length < MIN_LENGTH) {
      setMessage({ kind: "error", text: `New password needs at least ${MIN_LENGTH} characters.` });
      return;
    }
    if (next !== confirm) {
      setMessage({ kind: "error", text: "The new passwords do not match." });
      return;
    }
    setLoading(true);
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: ownerEmail,
      password: current,
    });
    if (verifyError) {
      setLoading(false);
      setMessage({ kind: "error", text: "Your current password is incorrect." });
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: next });
    setLoading(false);
    if (updateError) {
      setMessage({ kind: "error", text: "We couldn't change your password. Please try again." });
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setMessage({ kind: "ok", text: "Your password has been changed." });
  }

  return (
    <div className="max-w-md">
      <h1 className="mb-2 text-2xl font-semibold text-foreground">Account</h1>
      <p className="mb-8 text-muted-foreground">
        Signed in as <span className="font-medium text-foreground">{ownerEmail}</span>
      </p>
      <h2 className="mb-4 text-lg font-medium text-foreground">Change password</h2>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current-password">Current password</Label>
          <Input
            id="current-password"
            type="password"
            autoComplete="current-password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_LENGTH}
            required
            value={next}
            onChange={(e) => setNext(e.target.value)}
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
        <Button type="submit" className="h-11" disabled={loading}>
          {loading ? "Saving…" : "Change password"}
        </Button>
        <div aria-live="polite" className="min-h-6 text-sm">
          {message ? (
            <p className={message.kind === "ok" ? "text-foreground" : "text-destructive"}>
              {message.text}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
