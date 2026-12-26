import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Malex — Personal Math Studio",
    short_name: "Malex",
    description:
      "A calm, adaptive math studio from basics to Calculus — 3-minute placement, step-by-step course path, and smart review.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#fbf7f8",
    theme_color: "#c43f6f",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Today's Study",
        short_name: "Today",
        url: "/today",
      },
      {
        name: "Topic Map",
        short_name: "Map",
        url: "/map",
      },
      {
        name: "Interactive Visuals",
        short_name: "Visuals",
        url: "/labs",
      },
      {
        name: "Study Notes",
        short_name: "Notes",
        url: "/notebook",
      },
    ],
  };
}
