import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { LocalAIStatus } from "@/components/LocalAIStatus";

export const metadata: Metadata = {
  title: "MindForge",
  description: "A calm mental clarity and self-reflection tool.",
};

const navItems = [
  { href: "/brain-dump", label: "Brain Dump" },
  { href: "/discomfort", label: "Discomfort" },
  { href: "/insights", label: "Insights" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8">
          <header className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/" className="group w-fit">
              <span className="block text-lg font-semibold tracking-[0.18em] text-emerald-100">
                MindForge
              </span>
              <span className="mt-1 block text-xs text-slate-500 transition group-hover:text-slate-400">
                mental clarity, gently held
              </span>
            </Link>

            <nav className="flex flex-wrap gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 shadow-sm transition hover:border-emerald-200/30 hover:bg-emerald-100/10 hover:text-emerald-50"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </header>

          <main className="flex-1">{children}</main>
          <LocalAIStatus />
        </div>
      </body>
    </html>
  );
}
