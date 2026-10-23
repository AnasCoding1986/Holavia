import { createFileRoute } from "@tanstack/react-router";

import { PlaceholderPage } from "@/components/dashboard/placeholder-page";

export const Route = createFileRoute("/dashboard/articles")({
  component: () => (
    <PlaceholderPage title="Articles" line="Article tools arrive in the next step." />
  ),
});
