export type ContactValues = { name: string; email: string; message: string };
export type ContactErrors = Partial<Record<keyof ContactValues, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContact(v: ContactValues): ContactErrors {
  const e: ContactErrors = {};
  const name = v.name.trim();
  const email = v.email.trim();
  const message = v.message.trim();
  if (!name) e.name = "Please enter your name.";
  else if (name.length > 80) e.name = "Please keep your name under 80 characters.";
  if (!email) e.email = "Please enter your email.";
  else if (email.length > 254 || !EMAIL_RE.test(email))
    e.email = "Please enter a valid email address.";
  if (!message) e.message = "Please write a message.";
  else if (message.length < 10) e.message = "Please write at least 10 characters.";
  else if (message.length > 2000) e.message = "Please keep your message under 2000 characters.";
  return e;
}

/** The access key is usable only when set and not the placeholder. */
export function usableAccessKey(key: string | undefined): string | null {
  const k = key?.trim();
  return k && k !== "PASTE_KEY_HERE" ? k : null;
}

export function buildPayload(accessKey: string, v: ContactValues) {
  return {
    access_key: accessKey,
    name: v.name.trim(),
    email: v.email.trim(),
    message: v.message.trim(),
    subject: "New message from Holavia",
    from_name: "Holavia website",
    botcheck: false,
  };
}
