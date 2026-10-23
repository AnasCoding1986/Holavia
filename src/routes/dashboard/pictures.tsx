import { createFileRoute } from "@tanstack/react-router";

import { PlaceholderPage } from "@/components/dashboard/placeholder-page";

export const Route = createFileRoute("/dashboard/pictures")({
  component: () => (
    <PlaceholderPage title="Pictures" line="Picture uploads arrive in a later step." />
  ),
});
