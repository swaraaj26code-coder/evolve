import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "Evolve", short_name: "Evolve", description: "Training, food and recovery for your day, with the evidence beside it.", start_url: "/today", display: "standalone", background_color: "#fbf8f0", theme_color: "#fbf8f0", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
