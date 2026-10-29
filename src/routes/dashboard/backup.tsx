import { dashboardHead } from "@/lib/dashboard-head";
import { createFileRoute } from "@tanstack/react-router";

import { PlaceholderPage } from "@/components/dashboard/placeholder-page";

export const Route = createFileRoute("/dashboard/backup")({
  head: () => dashboardHead("Backup"),
  component: () => (
    <PlaceholderPage title="Backup" line="Backup and export arrive in a later step." />
  ),
});
