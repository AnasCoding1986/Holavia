import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileArchive, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { buildBackup, downloadBlob, zipPictures } from "@/lib/backup-client";
import { backupStatusFn, markBackupFn } from "@/lib/backup.functions";
import {
  BACKUP_MAX_BYTES,
  backupFileName,
  parseBackupText,
  validateBackup,
} from "@/lib/backup-schema";
import { dashboardHead } from "@/lib/dashboard-head";
import { englishDate } from "@/lib/public-types";
import type { RestoreSummary } from "@/lib/restore";

/**
 * Export, preview and restore run here in the browser with the owner's own
 * Supabase session (RLS limits writes to the owner), so backup files never
 * pass through a server function. The restore + sanitizer code loads only
 * when used on this page.
 */
async function loadRestore() {
  const [{ supabase }, restore] = await Promise.all([
    import("@/integrations/supabase/client"),
    import("@/lib/restore"),
  ]);
  return { supabase, ...restore };
}

export const Route = createFileRoute("/dashboard/backup")({
  head: () => dashboardHead("Backup"),
  component: BackupPage,
});

const BACKUP_STATUS_KEY = ["dashboard", "backup-status"] as const;
const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

const SUMMARY_ROWS: { key: keyof RestoreSummary; label: string }[] = [
  { key: "topics", label: "Topics" },
  { key: "images", label: "Pictures" },
  { key: "articles", label: "Articles" },
  { key: "pages", label: "Pages" },
  { key: "settings", label: "Settings" },
];

function SummaryTable({ summary, done = false }: { summary: RestoreSummary; done?: boolean }) {
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="text-muted-foreground">
          <th className="py-2 font-medium">Item</th>
          <th className="py-2 font-medium">{done ? "Added" : "Will be added"}</th>
          <th className="py-2 font-medium">{done ? "Updated" : "Will be updated"}</th>
        </tr>
      </thead>
      <tbody>
        {SUMMARY_ROWS.map(({ key, label }) => (
          <tr key={key} className="border-t border-border">
            <td className="py-2">{label}</td>
            <td className="py-2">{summary[key].add}</td>
            <td className="py-2">{summary[key].update}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BackupPage() {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: BACKUP_STATUS_KEY, queryFn: () => backupStatusFn() });
  const [exporting, setExporting] = useState(false);
  const [zipProgress, setZipProgress] = useState<{ done: number; total: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [restoreFile, setRestoreFile] = useState<unknown>(null);
  const [summary, setSummary] = useState<RestoreSummary | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [result, setResult] = useState<RestoreSummary | null>(null);

  async function downloadJson() {
    setExporting(true);
    try {
      const { supabase, exportBackup } = await loadRestore();
      const data = await exportBackup(supabase);
      const now = new Date();
      const file = buildBackup(data, now);
      downloadBlob(
        new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }),
        backupFileName(now),
      );
      const marked = await markBackupFn();
      queryClient.setQueryData(BACKUP_STATUS_KEY, marked);
      toast.success("Backup downloaded.");
    } catch (error) {
      toast.error(message(error, "The backup could not be made."));
    } finally {
      setExporting(false);
    }
  }

  async function downloadZip() {
    setZipProgress({ done: 0, total: 0 });
    try {
      const { supabase, exportBackup } = await loadRestore();
      const data = await exportBackup(supabase);
      const { blob, failed } = await zipPictures(data.images, (done, total) =>
        setZipProgress({ done, total }),
      );
      downloadBlob(blob, `holavia-pictures-${new Date().toISOString().slice(0, 10)}.zip`);
      if (failed.length)
        toast.warning(`${failed.length} picture files could not be downloaded.`, {
          description: failed.slice(0, 3).join(", "),
        });
      else toast.success("Pictures downloaded.");
    } catch (error) {
      toast.error(message(error, "The pictures could not be zipped."));
    } finally {
      setZipProgress(null);
    }
  }

  async function chooseFile(file: File | undefined) {
    if (!file) return;
    setRestoreError(null);
    setSummary(null);
    setResult(null);
    setConfirmText("");
    if (file.size > BACKUP_MAX_BYTES) {
      setRestoreError("This file is larger than 20 MB.");
      return;
    }
    setChecking(true);
    try {
      const parsed = parseBackupText(await file.text());
      if (!parsed.ok) {
        setRestoreError(parsed.error);
        return;
      }
      const { supabase, assertOwner, planRestore } = await loadRestore();
      await assertOwner(supabase);
      const { summary: planned } = await planRestore(supabase, parsed.file);
      setRestoreFile(parsed.file);
      setSummary(planned);
    } catch (error) {
      setRestoreError(message(error, "The file could not be checked."));
    } finally {
      setChecking(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function restore() {
    setRestoring(true);
    try {
      if (confirmText !== "RESTORE") throw new Error("Type RESTORE to confirm.");
      const parsed = validateBackup(restoreFile);
      if (!parsed.ok) throw new Error(parsed.error);
      const { supabase, runRestore } = await loadRestore();
      setResult(await runRestore(supabase, parsed.file));
      await queryClient.invalidateQueries();
      toast.success("Restore finished.");
      setSummary(null);
      setRestoreFile(null);
    } catch (error) {
      setRestoreError(message(error, "Restore did not finish."));
      toast.error("Restore did not finish.");
      setSummary(null);
      setRestoreFile(null);
    } finally {
      setRestoring(false);
      setConfirmText("");
    }
  }

  const zipping = zipProgress !== null;
  const percent = zipProgress?.total ? Math.round((zipProgress.done / zipProgress.total) * 100) : 0;

  return (
    <div className="max-w-2xl space-y-12">
      <div>
        <h1 className="mb-2 text-2xl font-semibold text-foreground">Backup</h1>
        <p className="text-muted-foreground">
          Keep a copy of your writing and pictures on your own computer.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Download a backup about once a month, and before big changes. Restoring only adds or
          updates; it never deletes anything already on the site.
        </p>
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
          {status.isPending ? (
            <Skeleton className="h-6 w-48" />
          ) : status.data?.lastBackupAt ? (
            <>Last backup: {englishDate(status.data.lastBackupAt)}</>
          ) : (
            "No backup yet."
          )}
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-h4 text-foreground">Download</h2>
        <div className="flex flex-wrap gap-2">
          <Button loading={exporting} onClick={() => void downloadJson()}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download backup
          </Button>
          <Button variant="outline" loading={zipping} onClick={() => void downloadZip()}>
            <FileArchive className="h-4 w-4" aria-hidden="true" />
            Download pictures (ZIP)
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          The backup holds every article (drafts too), page, topic, picture detail and setting. The
          ZIP holds the picture files themselves.
        </p>
        {zipping ? (
          <div className="space-y-2" aria-live="polite">
            <Progress value={percent} aria-label="Picture download progress" />
            <p className="text-sm text-muted-foreground">
              {zipProgress.total
                ? `${zipProgress.done} of ${zipProgress.total} files`
                : "Preparing the list of pictures…"}
            </p>
          </div>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-h4 text-foreground">Restore from backup</h2>
        <p className="text-sm text-muted-foreground">
          Adds and updates items from a backup file. Nothing on the site that is missing from the
          file is removed. You see a summary before anything changes.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          id="restore-file"
          onChange={(e) => void chooseFile(e.target.files?.[0])}
        />
        <Button variant="outline" loading={checking} onClick={() => fileInput.current?.click()}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          Choose backup file
        </Button>
        {restoreError ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 p-4 text-sm text-destructive"
          >
            {restoreError}
          </p>
        ) : null}
        {result ? (
          <div className="rounded-lg border border-border bg-surface p-4" role="status">
            <p className="mb-2 font-medium text-foreground">Restore finished.</p>
            <SummaryTable summary={result} done />
          </div>
        ) : null}
      </section>

      <Dialog
        open={summary !== null}
        onOpenChange={(open) => !open && !restoring && setSummary(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restore this backup?</DialogTitle>
            <DialogDescription>
              Items are matched by their id. Matching items are replaced by the version in the file;
              nothing else is removed.
            </DialogDescription>
          </DialogHeader>
          {summary ? <SummaryTable summary={summary} /> : null}
          <div className="space-y-2">
            <Label htmlFor="restore-confirm">Type RESTORE to confirm</Label>
            <Input
              id="restore-confirm"
              autoComplete="off"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" disabled={restoring} onClick={() => setSummary(null)}>
              Cancel
            </Button>
            <Button
              loading={restoring}
              disabled={confirmText !== "RESTORE"}
              onClick={() => void restore()}
            >
              Restore
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
