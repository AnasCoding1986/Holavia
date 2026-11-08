import { useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildPayload,
  validateContact,
  type ContactErrors,
  type ContactValues,
} from "@/lib/contact-form";

const EMPTY: ContactValues = { name: "", email: "", message: "" };

export function ContactForm({ accessKey, email }: { accessKey: string; email: string | null }) {
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [bot, setBot] = useState(false);
  const busy = useRef(false);

  const set = (k: keyof ContactValues) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (busy.current) return;
    const found = validateContact(values);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = (["name", "email", "message"] as const).find((k) => found[k]);
      if (first) document.getElementById(`contact-${first}`)?.focus();
      return;
    }
    busy.current = true;
    setStatus("sending");
    try {
      if (bot) {
        // Honeypot filled: silently drop.
        setValues(EMPTY);
        setStatus("sent");
        return;
      }
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(buildPayload(accessKey, values)),
      });
      const json = (await res.json().catch(() => null)) as { success?: boolean } | null;
      if (!res.ok || !json?.success) throw new Error("send failed");
      setValues(EMPTY);
      setStatus("sent");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }

  const field = (k: keyof ContactValues) => ({
    id: `contact-${k}`,
    name: k,
    value: values[k],
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `contact-${k}-error` : undefined,
  });
  const err = (k: keyof ContactValues) =>
    errors[k] ? (
      <p id={`contact-${k}-error`} className="mt-2 text-sm text-destructive">
        {errors[k]}
      </p>
    ) : null;

  return (
    <section aria-labelledby="contact-form-title" className="mt-8 border-t border-border pt-8">
      <h2 id="contact-form-title" className="text-h2">
        Send a message
      </h2>
      <form noValidate onSubmit={onSubmit} className="mt-6 space-y-6">
        <div>
          <Label htmlFor="contact-name">Name</Label>
          <Input
            {...field("name")}
            className="mt-2 min-h-11"
            autoComplete="name"
            maxLength={80}
            required
            onChange={(e) => set("name")(e.target.value)}
          />
          {err("name")}
        </div>
        <div>
          <Label htmlFor="contact-email">Email</Label>
          <Input
            {...field("email")}
            type="email"
            className="mt-2 min-h-11"
            autoComplete="email"
            inputMode="email"
            required
            onChange={(e) => set("email")(e.target.value)}
          />
          {err("email")}
        </div>
        <div>
          <Label htmlFor="contact-message">Message</Label>
          <Textarea
            {...field("message")}
            className="mt-2 min-h-40"
            maxLength={2000}
            required
            onChange={(e) => set("message")(e.target.value)}
          />
          {err("message")}
        </div>
        <input
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
          checked={bot}
          onChange={(e) => setBot(e.target.checked)}
        />
        <Button
          type="submit"
          className="min-h-11 w-full sm:w-auto"
          loading={status === "sending"}
          disabled={status === "sending"}
        >
          {status === "sending" ? "Sending…" : "Send message"}
        </Button>
        <div aria-live="polite">
          {status === "sent" && (
            <p className="text-foreground">Thank you. Your message has been sent.</p>
          )}
          {status === "error" && (
            <p className="text-destructive">
              Something went wrong. Please try again, or email us directly.
              {email && (
                <>
                  {" "}
                  <a
                    className="inline-flex min-h-11 items-center break-all text-terracotta-text underline"
                    href={`mailto:${email}`}
                  >
                    {email}
                  </a>
                </>
              )}
            </p>
          )}
        </div>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        Your message is sent by email and is not stored on this site.{" "}
        <Link
          to="/privacy"
          className="inline-flex min-h-11 items-center text-terracotta-text underline"
        >
          Privacy
        </Link>
      </p>
    </section>
  );
}
