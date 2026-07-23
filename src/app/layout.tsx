import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "期末复习 Agent",
  description: "面向大学生期末复习的多用户 AI 学习工作台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
