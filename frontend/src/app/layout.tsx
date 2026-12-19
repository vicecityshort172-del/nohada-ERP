import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nohada Trading PLC — Clearing & Freight ERP',
  description: 'Customs Clearing, Inland Freight, HR & Multi-Bank Settlement ERP'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-800">{children}</body>
    </html>
  );
}
