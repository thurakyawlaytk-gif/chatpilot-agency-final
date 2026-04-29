import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PilotHub by ChatPilot",
    short_name: "PilotHub",
    description: "Myanmar Business AI Guide Platform",
    start_url: "/",
    display: "standalone",
    background_color: "#060b12",
    theme_color: "#22c58b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
