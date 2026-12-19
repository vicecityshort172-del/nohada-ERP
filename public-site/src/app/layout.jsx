import './globals.css';
import { LangProvider } from '../context/LangContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import FloatingChat from '../components/FloatingChat';

export const metadata = {
  title: 'NOHADA TRADING PLC | ኖሃዳ ትሬዲንግ ኃ/የተ/የግ/ማ',
  description: 'You Shop, We Ship, We Deliver — Customs Clearing, Ocean & Air Freight, Inland Transport.',
  icons: { icon: '/nohada-logo.png' }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Noto+Sans+Ethiopic:wght@400;500;600;700;900&family=Playfair+Display:wght@700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-white text-[#0F2C59] antialiased selection:bg-[#FEF3C7] selection:text-[#0F2C59]">
        <LangProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <FloatingChat />
        </LangProvider>
      </body>
    </html>
  );
}
