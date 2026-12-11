import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AI Learning Hub",
    short_name: "Learning Hub",
    description: "Daily AI engineering tracker: focus timer, check-ins, roadmap, notes and wins.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1120",
    theme_color: "#4f46e5",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Capture a note", url: "/capture" },
      { name: "Events", url: "/events" },
    ],
  };
}
