import { createFileRoute } from "@tanstack/react-router";
import PixelButton from "../components/PixelButton";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pixel Button" },
      { name: "description", content: "A tactile pixel-art clicker with golden rewards and satisfying sound effects." },
      { property: "og:title", content: "Pixel Button" },
      { property: "og:description", content: "Press the pixel button to collect golden rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="pixel-game">
      <PixelButton />
    </main>
  );
}
