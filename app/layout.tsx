import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const image = `${protocol}://${host}/og.png`;
  return {
    title: "拾光 · 我的生活手帐",
    description: "收藏日常文字、心情与照片的私人电子手帐。",
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
    openGraph: { title: "拾光 · 我的生活手帐", description: "收藏每一个值得记住的日常。", images: [{ url: image, width: 1792, height: 939 }] },
    twitter: { card: "summary_large_image", title: "拾光 · 我的生活手帐", description: "收藏每一个值得记住的日常。", images: [image] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN" suppressHydrationWarning><body>{children}</body></html>;
}
