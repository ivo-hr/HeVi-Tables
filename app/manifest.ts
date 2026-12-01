import type { MetadataRoute } from "next";
import { getServerTranslator } from "@/lib/i18n-server";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { locale, t } = await getServerTranslator();
  return {
    name: "Tablazo",
    short_name: "Tablazo",
    description: t("Predicciones entre amigos y ránkings con memoria.", "Predictions among friends and leaderboards that never forget."),
    start_url: "/",
    id: "/",
    display: "standalone",
    background_color: "#fff8eb",
    theme_color: "#f4efe5",
    orientation: "portrait-primary",
    lang: locale,
    categories: ["social", "entertainment"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any"
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any"
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable"
      }
    ]
  };
}
