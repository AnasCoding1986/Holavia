import { z } from "zod";

/** Social networks the owner can link; WhatsApp is stored as digits only. */
export const SOCIAL_KEYS = ["facebook", "instagram", "youtube", "x", "linkedin"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];
export const SOCIAL_LABELS: Record<SocialKey | "whatsapp", string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
};

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Keeps digits only; a phone number needs 7–15 digits (E.164 length). */
export function whatsappDigits(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 ? digits : null;
}

export function whatsappUrl(digits: string): string {
  return `https://wa.me/${digits}`;
}

const text = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters.`).default("");
const httpsLink = z
  .string()
  .trim()
  .default("")
  .refine((v) => v === "" || isHttpsUrl(v), "Use a full link starting with https://");

export const settingsSchema = z.object({
  blogTitle: z
    .string()
    .trim()
    .min(1, "Add a blog title.")
    .max(60, "Keep this under 60 characters."),
  tagline: text(140),
  homeWelcome: text(120),
  footerText: text(200),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .default("")
    .refine(
      (v) => v === "" || z.string().email().safeParse(v).success,
      "Enter a valid email address.",
    ),
  social: z.object({
    facebook: httpsLink,
    instagram: httpsLink,
    youtube: httpsLink,
    x: httpsLink,
    linkedin: httpsLink,
    whatsapp: z
      .string()
      .trim()
      .default("")
      .refine((v) => whatsappDigits(v) !== null, "Enter a phone number with its country code."),
  }),
  profileImageId: z.string().uuid().nullable(),
  shareImageId: z.string().uuid().nullable(),
});

export type SettingsInput = z.input<typeof settingsSchema>;
export type SettingsValues = z.output<typeof settingsSchema>;

/** Field path → first message, for inline errors. */
export function settingsFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Validated form values → site_settings columns. Empty values become null / are omitted. */
export function toSettingsRow(values: SettingsValues) {
  const social: Record<string, string> = {};
  for (const key of SOCIAL_KEYS) if (values.social[key]) social[key] = values.social[key];
  const digits = whatsappDigits(values.social.whatsapp);
  if (digits) social["whatsapp"] = digits;
  return {
    blog_title: values.blogTitle,
    tagline: values.tagline || null,
    home_welcome: values.homeWelcome || null,
    footer_text: values.footerText || null,
    contact_email: values.contactEmail || null,
    social_links: social,
    profile_image_id: values.profileImageId,
    default_share_image_id: values.shareImageId,
  };
}

/** Stored social_links → form strings (unknown keys ignored). */
export function socialFormValues(value: unknown): Record<SocialKey | "whatsapp", string> {
  const source =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const pick = (k: string) => (typeof source[k] === "string" ? (source[k] as string) : "");
  return {
    facebook: pick("facebook"),
    instagram: pick("instagram"),
    youtube: pick("youtube"),
    x: pick("x"),
    linkedin: pick("linkedin"),
    whatsapp: pick("whatsapp"),
  };
}
