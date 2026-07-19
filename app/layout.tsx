import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const image = `${protocol}://${host}/assets/themes/magic-academy/images/castle-day.avif`;
  return {
    title: "艾尔登霍尔 · 英伦魔法学院",
    description: "进入湖畔魔法学院，在羊皮纸日记中收藏文字、心情与照片。",
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
    openGraph: { title: "艾尔登霍尔 · 英伦魔法学院", description: "进入完整魔法世界，展开你的羊皮纸日记。", images: [{ url: image, width: 2400, height: 1800 }] },
    twitter: { card: "summary_large_image", title: "艾尔登霍尔 · 英伦魔法学院", description: "进入完整魔法世界，展开你的羊皮纸日记。", images: [image] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN" suppressHydrationWarning><body>{children}</body></html>;
}
