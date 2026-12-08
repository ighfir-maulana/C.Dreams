import { Outlet, useLocation } from "react-router";
import { useEffect } from "react";
import Footer from "@/components/store/Footer";
import Navbar from "@/components/store/Navbar";

/** Kerangka halaman toko (pembeli): navbar hitam-putih + footer hitam sesuai Figma. */
export default function StoreLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-white font-montserrat text-cd-ink">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
