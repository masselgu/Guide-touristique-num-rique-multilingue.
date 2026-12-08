import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Maroc Guide",
    short_name: "Maroc Guide",
    description: "A multilingual travel guide to Morocco",
    start_url: "/?source=pwa",
    display: "standalone",
    background_color: "#f7f1e8",
    theme_color: "#c4572b",
    lang: "fr",
    dir: "ltr",
    icons: [
      { src: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  }
}
