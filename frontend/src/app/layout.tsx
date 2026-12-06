
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChatSphere",
  description: "Connect and chat with people",
};

const themeScript = `
  (function () {
    try {
      var theme = localStorage.getItem("chatsphere-theme");
      if (theme === "light" || theme === "dark") {
        document.documentElement.setAttribute("data-theme", theme);
      }
    } catch (error) {}
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
