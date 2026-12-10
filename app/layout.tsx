import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { StoryAudioProvider } from "@/components/story/story-audio";

export const metadata = {
  title: "CodeWrapped — Your year in code",
  description: "Your year in code. Your story in commits.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><StoryAudioProvider>{children}</StoryAudioProvider></body>
    </html>
  );
}
