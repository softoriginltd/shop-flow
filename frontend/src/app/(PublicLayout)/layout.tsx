import type { ReactNode } from "react";
import MainFooter from "@/components/Share/Footer/MainFooter";
import MainNavbar from "@/components/Share/Navbar/MainNavbar";
import GoogleTranslate from "@/components/GoogleTranslate/GoogleTranslate";
import FloatingContactButtons from "@/components/Share/FloatingContactButtons";

interface PublicLayoutProps {
  children: ReactNode;
}

export default function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <MainNavbar />
      <GoogleTranslate />

      <main className="flex-1">{children}</main>

      <FloatingContactButtons />
      <MainFooter />
      {/* <ToastContainer position="top-right" /> */}
    </div>
  );
}
