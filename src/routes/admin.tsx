import { createFileRoute, redirect } from "@tanstack/react-router";
import { checkCurrentUserIsOwner } from "@/lib/owner-client";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async () => {
    const result = await checkCurrentUserIsOwner();
    throw redirect({ to: result.status === "owner" ? "/dashboard" : "/login", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Owner access · Holavia" },
      { name: "description", content: "Private dashboard access for the Holavia owner." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Owner access · Holavia" },
      { property: "og:description", content: "Private dashboard access for the Holavia owner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => null,
  pendingComponent: () => null,
});
