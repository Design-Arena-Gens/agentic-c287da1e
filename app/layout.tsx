import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DHA Panic Dashboard',
  description: 'Rapid response panic button dashboard for DHA portal',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <header className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="h1">DHA Panic Dashboard</h1>
              <p className="muted">Immediate alerting, acknowledgment, and incident tracking</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span className="hidden sm:inline">Status:</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                Ready
              </span>
            </div>
          </header>
          {children}
          <footer className="mt-10 text-center text-sm text-gray-500">
            ? {new Date().getFullYear()} DHA. All rights reserved.
          </footer>
        </div>
      </body>
    </html>
  );
}
