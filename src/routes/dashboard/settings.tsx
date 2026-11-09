import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PicturePicker } from "@/components/dashboard/picture-picker";
import { Picture } from "@/components/picture";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { dashboardHead } from "@/lib/dashboard-head";
import type { ImageRow } from "@/lib/dashboard-types";
import {
  settingsFieldErrors,
  settingsSchema,
  SOCIAL_KEYS,
  SOCIAL_LABELS,
  socialFormValues,
  type SettingsInput,
} from "@/lib/settings-schema";
import { getSettingsFn, saveSettingsFn } from "@/lib/site.functions";

export const Route = createFileRoute("/dashboard/settings")({
  head: () => dashboardHead("Settings"),
  component: SettingsPage,
});

const KEY = ["dashboard", "settings"] as const;

function SettingsPage() {
  const query = useQuery({ queryKey: KEY, queryFn: () => getSettingsFn() });
  if (query.isPending)
    return (
      <div className="max-w-2xl space-y-4" aria-label="Loading settings">
        <Skeleton className="h-8 w-48" />
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  if (query.isError)
    return <p className="text-muted-foreground">Settings could not be loaded. Please refresh.</p>;
  return <SettingsForm initial={query.data} />;
}

function SettingsForm({ initial }: { initial: Awaited<ReturnType<typeof getSettingsFn>> }) {
  const queryClient = useQueryClient();
  const row = initial.row;
  const [values, setValues] = useState<Omit<SettingsInput, "profileImageId" | "shareImageId">>({
    blogTitle: row?.blog_title ?? "Holavia",
    tagline: row?.tagline ?? "",
    homeWelcome: row?.home_welcome ?? "",
    footerText: row?.footer_text ?? "",
    contactEmail: row?.contact_email ?? "",
    social: socialFormValues(row?.social_links),
  });
  const [profile, setProfile] = useState<ImageRow | null>(initial.profile);
  const [share, setShare] = useState<ImageRow | null>(initial.share);
  const [picker, setPicker] = useState<"profile" | "share" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [firstError, setFirstError] = useState<string | null>(null);

  useEffect(() => {
    if (firstError) document.getElementById(firstError)?.focus();
  }, [firstError]);

  const set = (key: keyof typeof values, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));
  const setSocial = (key: string, value: string) =>
    setValues((v) => ({ ...v, social: { ...v.social, [key]: value } }));

  function showErrors(next: Record<string, string>) {
    setErrors(next);
    const first = Object.keys(next)[0];
    setFirstError(first ? `field-${first}` : null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const input: SettingsInput = {
      ...values,
      profileImageId: profile?.id ?? null,
      shareImageId: share?.id ?? null,
    };
    const local = settingsSchema.safeParse(input);
    if (!local.success) {
      showErrors(settingsFieldErrors(local.error));
      return;
    }
    setSaving(true);
    try {
      const result = await saveSettingsFn({ data: input });
      if (!result.ok) {
        showErrors(result.errors);
        return;
      }
      showErrors({});
      await queryClient.invalidateQueries({ queryKey: KEY });
      toast.success("Saved. It can take up to 5 minutes to appear on the site.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  const field = (id: string, label: string, input: React.ReactNode, note?: string) => (
    <div className="space-y-2">
      <Label htmlFor={`field-${id}`}>{label}</Label>
      {input}
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      {errors[id] ? (
        <p id={`error-${id}`} className="text-sm text-destructive">
          {errors[id]}
        </p>
      ) : null}
    </div>
  );
  const aria = (id: string) => ({
    id: `field-${id}`,
    "aria-invalid": errors[id] ? true : undefined,
    "aria-describedby": errors[id] ? `error-${id}` : undefined,
  });

  const pictureField = (
    id: "profileImageId" | "shareImageId",
    label: string,
    note: string,
    image: ImageRow | null,
    clear: () => void,
    open: () => void,
  ) => (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <p className="text-sm text-muted-foreground">{note}</p>
      {image ? (
        <Picture
          storagePath={image.storage_path}
          widths={image.widths}
          width={image.width}
          height={image.height}
          alt={image.alt_text}
          sizes="320px"
          className="aspect-[16/9] w-full max-w-xs rounded-lg bg-muted object-cover"
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" id={`field-${id}`} onClick={open}>
          {image ? "Change picture" : "Choose picture"}
        </Button>
        {image ? (
          <Button type="button" variant="ghost" onClick={clear}>
            Remove
          </Button>
        ) : null}
      </div>
      {errors[id] ? <p className="text-sm text-destructive">{errors[id]}</p> : null}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="max-w-2xl space-y-8">
      <div>
        <h1 className="mb-2 text-2xl font-semibold text-foreground">Settings</h1>
        <p className="text-muted-foreground">
          These details appear in the site header, footer, home page and contact page.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Changes show on the public site within about five minutes.
        </p>
      </div>

      <section className="space-y-6">
        <h2 className="text-h4 text-foreground">The blog</h2>
        {field(
          "blogTitle",
          "Blog title",
          <Input
            {...aria("blogTitle")}
            value={values.blogTitle}
            maxLength={60}
            onChange={(e) => set("blogTitle", e.target.value)}
          />,
        )}
        {field(
          "tagline",
          "Tagline",
          <Input
            {...aria("tagline")}
            value={values.tagline}
            maxLength={140}
            onChange={(e) => set("tagline", e.target.value)}
          />,
          "Up to 140 characters. Leave empty to use the default line.",
        )}
        {field(
          "homeWelcome",
          "Home welcome line",
          <Input
            {...aria("homeWelcome")}
            value={values.homeWelcome}
            maxLength={120}
            onChange={(e) => set("homeWelcome", e.target.value)}
          />,
          "Up to 120 characters.",
        )}
        {field(
          "footerText",
          "Footer text",
          <Textarea
            {...aria("footerText")}
            value={values.footerText}
            maxLength={200}
            onChange={(e) => set("footerText", e.target.value)}
          />,
          "Up to 200 characters.",
        )}
        {field(
          "contactEmail",
          "Contact email",
          <Input
            {...aria("contactEmail")}
            type="email"
            autoComplete="email"
            value={values.contactEmail}
            onChange={(e) => set("contactEmail", e.target.value)}
          />,
          "Shown on the contact page. Leave empty to hide it.",
        )}
      </section>

      <section className="space-y-6">
        <h2 className="text-h4 text-foreground">Social links</h2>
        {SOCIAL_KEYS.map((key) =>
          field(
            `social.${key}`,
            SOCIAL_LABELS[key],
            <Input
              {...aria(`social.${key}`)}
              type="url"
              inputMode="url"
              placeholder="https://"
              value={values.social[key]}
              onChange={(e) => setSocial(key, e.target.value)}
            />,
          ),
        )}
        {field(
          "social.whatsapp",
          "WhatsApp number",
          <Input
            {...aria("social.whatsapp")}
            type="tel"
            inputMode="tel"
            placeholder="+880 1712 345678"
            value={values.social.whatsapp}
            onChange={(e) => setSocial("whatsapp", e.target.value)}
          />,
          "Include the country code. Readers get a wa.me link.",
        )}
      </section>

      <section className="space-y-6">
        <h2 className="text-h4 text-foreground">Pictures</h2>
        {pictureField(
          "profileImageId",
          "Profile photo",
          "Shown on the About page.",
          profile,
          () => setProfile(null),
          () => setPicker("profile"),
        )}
        {pictureField(
          "shareImageId",
          "Default share image",
          "Used when a page without its own picture is shared.",
          share,
          () => setShare(null),
          () => setPicker("share"),
        )}
        <PicturePicker
          open={picker !== null}
          onOpenChange={(open) => !open && setPicker(null)}
          title={picker === "profile" ? "Choose a profile photo" : "Choose a share image"}
          onSelect={(image) => (picker === "profile" ? setProfile(image) : setShare(image))}
        />
      </section>

      <Button type="submit" loading={saving}>
        Save settings
      </Button>
    </form>
  );
}
