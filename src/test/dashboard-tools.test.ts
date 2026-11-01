import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/integrations/supabase/types";
import { backupIsDue, parseBackupText, validateBackup } from "@/lib/backup-schema";
import { socialLinks } from "@/lib/public-types";
import { BACKUP_COLUMNS, runRestore } from "@/lib/restore";
import { settingsSchema, toSettingsRow, whatsappDigits } from "@/lib/settings-schema";
import { deleteTopic, freeTopicSlug, topicDeleteBlock } from "@/lib/topic-ops";

type Call = { method: string; url: URL; body: unknown };

/** Real supabase-js requests against a fetch fake that records every call. */
function fakeClient(respond: (call: Call) => { body: unknown; count?: number; status?: number }) {
  const calls: Call[] = [];
  const client = createClient<Database>("https://db.test", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(
          typeof input === "string" ? input : input instanceof URL ? input : input.url,
        );
        const method = init?.method ?? "GET";
        const call = { method, url, body: init?.body ? JSON.parse(String(init.body)) : null };
        calls.push(call);
        const { body, count = 0, status = 200 } = respond(call);
        return new Response(method === "HEAD" ? null : JSON.stringify(body), {
          status,
          headers: { "content-type": "application/json", "content-range": `0-0/${count}` },
        });
      },
    },
  });
  vi.spyOn(client.auth, "getUser").mockResolvedValue({
    data: { user: { id: "99999999-9999-4999-8999-999999999999" } },
    error: null,
  } as never);
  return { client, calls };
}

/** Answers has_role with true and passes everything else to `respond`. */
function asOwner(respond: (call: Call) => { body: unknown; count?: number; status?: number }) {
  return (call: Call) =>
    call.url.pathname.endsWith("/rpc/has_role") ? { body: true } : respond(call);
}

const T = "11111111-1111-4111-8111-111111111111";
const A = "22222222-2222-4222-8222-222222222222";
const stamp = "2026-10-01T10:00:00.000Z";
function backup(overrides: Record<string, unknown> = {}) {
  return {
    format_version: 1,
    exported_at: stamp,
    site_settings: [],
    topics: [{ id: T, name: "Food", slug: "food", sort_order: 1, created_at: stamp }],
    pages: [],
    images: [],
    articles: [
      {
        id: A,
        title: "Breakfast",
        slug: "breakfast",
        excerpt: null,
        body_json: {},
        body_html: "<p>Oats</p><script>x</script>",
        body_text: "Oats",
        status: "published",
        topic_id: T,
        cover_image_id: null,
        featured: false,
        published_at: stamp,
        reading_time_minutes: 1,
        created_at: stamp,
        updated_at: stamp,
      },
    ],
    ...overrides,
  };
}

describe("Topics", () => {
  it("blocks deleting a topic that still has articles, without deleting", async () => {
    const { client, calls } = fakeClient(() => ({ body: [], count: 3 }));
    await expect(deleteTopic(client, T)).rejects.toThrow(
      "Move its 3 articles to another topic first.",
    );
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
  });
  it("deletes an empty topic", async () => {
    const { client, calls } = fakeClient(() => ({ body: [], count: 0 }));
    await deleteTopic(client, T);
    expect(calls.filter((c) => c.method === "DELETE")).toHaveLength(1);
    expect(topicDeleteBlock(1)).toBe("Move its 1 article to another topic first.");
  });
  it("adds -2 when the topic slug is taken", async () => {
    const { client } = fakeClient(() => ({ body: [{ slug: "sleep" }] }));
    expect(await freeTopicSlug(client, "Sleep")).toBe("sleep-2");
    const free = fakeClient(() => ({ body: [] }));
    expect(await freeTopicSlug(free.client, "Sleep")).toBe("sleep");
  });
});

describe("Restore validation", () => {
  it("accepts a valid file", () => {
    expect(validateBackup(backup()).ok).toBe(true);
  });
  it("rejects malformed files", () => {
    expect(parseBackupText("{not json").ok).toBe(false);
    expect(validateBackup(backup({ format_version: 2 })).ok).toBe(false);
    expect(validateBackup({ format_version: 1 }).ok).toBe(false);
    expect(validateBackup(backup({ topics: [{ id: "nope", name: "x" }] })).ok).toBe(false);
    const two = backup();
    two.articles = [
      { ...two.articles[0]!, featured: true },
      {
        ...two.articles[0]!,
        id: "33333333-3333-4333-8333-333333333333",
        slug: "b",
        featured: true,
      },
    ];
    expect(validateBackup(two).ok).toBe(false);
  });
  it("rejects files over 20 MB", () => {
    expect(parseBackupText(" ".repeat(20 * 1024 * 1024 + 1))).toEqual({
      ok: false,
      error: "This file is larger than 20 MB.",
    });
  });
});

describe("Restore is merge-only", () => {
  it("upserts in order and never deletes rows", async () => {
    const { client, calls } = fakeClient(asOwner(() => ({ body: [] })));
    const parsed = validateBackup(backup());
    if (!parsed.ok) throw new Error(parsed.error);
    const summary = await runRestore(client, parsed.file);
    expect(summary.topics).toEqual({ add: 1, update: 0 });
    expect(summary.articles).toEqual({ add: 1, update: 0 });
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    const writes = calls
      .filter((c) => c.method === "POST" && !c.url.pathname.includes("/rpc/"))
      .map((c) => c.url.pathname.split("/").pop());
    expect(writes).toEqual(["topics", "images", "articles"].filter((t) => t !== "images"));
    const article = calls.find((c) => c.method === "POST" && c.url.pathname.endsWith("/articles"));
    expect(JSON.stringify(article?.body)).not.toContain("<script>");
    expect(JSON.stringify(article?.body)).toContain(stamp);
  });

  it("refuses to start for a signed-in user who is not the owner", async () => {
    const { client, calls } = fakeClient((c) =>
      c.url.pathname.endsWith("/rpc/has_role") ? { body: false } : { body: [] },
    );
    const parsed = validateBackup(backup());
    if (!parsed.ok) throw new Error(parsed.error);
    await expect(runRestore(client, parsed.file)).rejects.toThrow("Only the owner");
    expect(calls.filter((c) => c.method !== "GET" && !c.url.pathname.includes("/rpc/"))).toEqual(
      [],
    );
  });

  it("undo payload never contains the generated search column", async () => {
    const parsed = validateBackup(backup());
    if (!parsed.ok) throw new Error(parsed.error);
    const current = { ...parsed.file.articles[0]!, title: "Before restore" };
    const { client, calls } = fakeClient(
      asOwner((c) => {
        const table = c.url.pathname.split("/").pop();
        if (c.method === "GET" && table === "articles") {
          // Model PostgREST: "search" only comes back when it is selected.
          const select = c.url.searchParams.get("select") ?? "";
          const all =
            select === "*" ||
            select
              .split(",")
              .map((x) => x.trim())
              .includes("search");
          return { body: [all ? { ...current, search: "'x':1" } : current] };
        }
        if (
          c.method === "POST" &&
          table === "articles" &&
          JSON.stringify(c.body).includes("Before restore")
        )
          return { body: [] };
        if (c.method === "POST" && table === "articles")
          return { body: { message: "fail" }, status: 400 };
        return { body: [] };
      }),
    );
    await expect(runRestore(client, parsed.file)).rejects.toThrow("put back");
    const read = calls.find((c) => c.method === "GET" && c.url.pathname.endsWith("/articles"));
    expect(read?.url.searchParams.get("select")).toBe(BACKUP_COLUMNS.articles.replace(/\s/g, ""));
    const undoWrites = calls.filter(
      (c) => c.method === "POST" && JSON.stringify(c.body).includes("Before restore"),
    );
    expect(undoWrites.length).toBeGreaterThan(0);
    for (const w of calls.filter((c) => c.method !== "GET"))
      expect(JSON.stringify(w.body)).not.toContain('"search"');
  });
});

describe("Settings validation", () => {
  const base = {
    blogTitle: "Holavia",
    contactEmail: "",
    social: {},
    profileImageId: null,
    shareImageId: null,
  };
  it("validates the contact email", () => {
    expect(settingsSchema.safeParse({ ...base, contactEmail: "not-an-email" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...base, contactEmail: "hello@holavia.com" }).success).toBe(
      true,
    );
  });
  it("accepts https social links only", () => {
    expect(
      settingsSchema.safeParse({ ...base, social: { facebook: "http://facebook.com/x" } }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({ ...base, social: { x: "javascript:alert(1)" } }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({ ...base, social: { instagram: "https://instagram.com/holavia" } })
        .success,
    ).toBe(true);
  });
  it("stores WhatsApp as digits and renders a wa.me link", () => {
    expect(whatsappDigits("+880 1712-345678")).toBe("8801712345678");
    expect(whatsappDigits("call me")).toBeNull();
    expect(settingsSchema.safeParse({ ...base, social: { whatsapp: "abc" } }).success).toBe(false);
    const parsed = settingsSchema.parse({ ...base, social: { whatsapp: "+880 1712 345678" } });
    const row = toSettingsRow(parsed);
    expect(row.social_links).toEqual({ whatsapp: "8801712345678" });
    expect(socialLinks(row.social_links)).toEqual([
      { label: "WhatsApp", url: "https://wa.me/8801712345678" },
    ]);
  });
  it("requires a blog title of at most 60 characters", () => {
    expect(settingsSchema.safeParse({ ...base, blogTitle: " " }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...base, blogTitle: "a".repeat(61) }).success).toBe(false);
  });
});

describe("Backup reminder", () => {
  it("shows when there is no backup or it is older than 30 days", () => {
    const now = new Date("2026-10-31T12:00:00Z");
    expect(backupIsDue(null, now)).toBe(true);
    expect(backupIsDue("2026-09-30T11:00:00Z", now)).toBe(true);
    expect(backupIsDue("2026-10-20T12:00:00Z", now)).toBe(false);
  });
});
