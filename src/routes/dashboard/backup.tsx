import { createFileRoute } from "@tanstack/react-router";

import { PlaceholderPage } from "@/components/dashboard/placeholder-page";

export const Route = createFileRoute("/dashboard/backup")({
  component: () => (
    <PlaceholderPage title="Backup" line="Backup and export arrive in a later step." />
  ),
});
