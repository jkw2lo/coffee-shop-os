import type { MetadataRoute } from "next";

/** Installable on iPads and phones: opens full screen from the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shop OS",
    short_name: "Shop OS",
    description: "Recipes, checklists, stock and ordering for your coffee shop.",
    start_url: "/",
    display: "standalone",
    background_color: "#22140e",
    theme_color: "#3e261c",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
