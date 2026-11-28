import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AFINA — Панель управления",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
