import { dashboardHead } from "@/lib/dashboard-head";
import { createFileRoute } from "@tanstack/react-router";

import { PlaceholderPage } from "@/components/dashboard/placeholder-page";

export const Route = createFileRoute("/dashboard/settings")({
  head: () => dashboardHead("Settings"),
  component: () => (
    <PlaceholderPage title="Settings" line="Site settings arrive in a later step." />
  ),
});
