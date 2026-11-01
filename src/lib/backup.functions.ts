import { createServerFn } from "@tanstack/react-start";

import { requireOwner } from "@/lib/require-owner";

/**
 * Small owner-only backup helpers. Export, restore preview and restore run in
 * the browser (src/lib/restore.ts) so no backup payload passes through a
 * server function body limit.
 */

export const backupStatusFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("site_settings")
      .select("last_backup_at")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw new Error("Could not load the backup status.");
    return { lastBackupAt: data?.last_backup_at ?? null };
  });

export const markBackupFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const now = new Date().toISOString();
    const { error } = await context.supabase
      .from("site_settings")
      .update({ last_backup_at: now })
      .eq("id", 1);
    if (error) throw new Error("The backup downloaded, but its date could not be recorded.");
    return { lastBackupAt: now };
  });
