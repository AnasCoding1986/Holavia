import { dashboardHead } from "@/lib/dashboard-head";
import { createFileRoute } from "@tanstack/react-router";

import { PlaceholderPage } from "@/components/dashboard/placeholder-page";

export const Route = createFileRoute("/dashboard/topics")({
  head: () => dashboardHead("Topics"),
  component: () => <PlaceholderPage title="Topics" line="Topic editing arrives in a later step." />,
});
