import "flatpickr/dist/flatpickr.css";
import "jsvectormap/dist/jsvectormap.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "simplebar-react/dist/simplebar.min.css";
import "swiper/swiper-bundle.css";
import App from "./App.tsx";
import { AppWrapper } from "./components/common/PageMeta.tsx";
import { LanguageProvider } from "./context/LanguageContext.tsx";
import { AuthProvider } from "./store/auth.tsx";
import { CartProvider } from "./store/cart.tsx";
import { LikesProvider } from "./store/likes.tsx";
import "./i18n";
import "../css/app.css";

// Hanya mode terang: bersihkan sisa pilihan tema lama.
document.documentElement.classList.remove("dark");
localStorage.removeItem("theme");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
      <LanguageProvider>
        <AppWrapper>
          <AuthProvider>
            <CartProvider>
              <LikesProvider>
                <App />
              </LikesProvider>
            </CartProvider>
          </AuthProvider>
        </AppWrapper>
      </LanguageProvider>
  </StrictMode>,
);
