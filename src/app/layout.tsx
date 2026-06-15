import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LS Образовательная Платформа",
  description: "Клиентская часть образовательной платформы LS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="h-full">
      <body className="min-h-full flex flex-col font-sans bg-gray-300 text-gray-950 antialiased">
        <header className="border-b border-gray-400 bg-gray-300">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-xl font-bold tracking-tight text-gray-900">LS Platform</span>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">PWA</span>
              </div>
              <nav className="flex items-center gap-6 text-sm font-medium text-gray-700">
                <a href="/" className="hover:text-blue-600">Главная</a>
                <a href="#trainer" className="hover:text-blue-600">Тренажер</a>
              </nav>
            </div>
          </div>
        </header>

        <main className="flex-1 flex flex-col">
          {children}
        </main>

        <footer className="border-t border-gray-400 bg-gray-300 py-6 text-center text-xs text-gray-500">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p>© {new Date().getFullYear()} LS Platform. Все права защищены.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
