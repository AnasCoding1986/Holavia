import { createFileRoute, redirect } from "@tanstack/react-router";

// Until the public home page is implemented, open the existing owner login
// rather than displaying the template's Lovable loading-screen image.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Holavia — Food, sleep, mind and movement" },
      { name: "description", content: "Unhurried health notes on food, sleep, mind and movement from Holavia." },
      { property: "og:title", content: "Holavia — Food, sleep, mind and movement" },
      { property: "og:description", content: "Unhurried health notes on food, sleep, mind and movement from Holavia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/login", replace: true });
  },
});
