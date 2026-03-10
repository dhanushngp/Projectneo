import "@/app/styles.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "ProjectNeo",
  description: "Track learning from YouTube playlists and issue certificates."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

