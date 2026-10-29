import { dashboardHead } from "@/lib/dashboard-head";
import { createFileRoute } from "@tanstack/react-router";

import { PlaceholderPage } from "@/components/dashboard/placeholder-page";

export const Route = createFileRoute("/dashboard/pages")({
  head: () => dashboardHead("Pages"),
  component: () => <PlaceholderPage title="Pages" line="Page editing arrives in a later step." />,
});
