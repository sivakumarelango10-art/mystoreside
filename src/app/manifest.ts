import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Storehub",
    short_name: "Storehub",
    description: "Run your Instagram and WhatsApp shop from one link.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FFF4EA",
    theme_color: "#17140F",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
