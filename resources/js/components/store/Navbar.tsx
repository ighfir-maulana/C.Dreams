import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/store/auth";
import { useCart } from "@/store/cart";
import { useLikes } from "@/store/likes";
import { cn } from "@/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("text-xl font-bold italic tracking-tight", className)}>
      C.Dreams
    </span>
  );
}

export default function Navbar() {
  const { t } = useTranslation("store");
  const { language, setLanguage } = useLanguage();
  const { user } = useAuth();
  const { summary } = useCart();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const { likedSlugs } = useLikes();
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const bagRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setLangOpen(false);
    setBagOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!bagOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !bagRef.current?.contains(e.target as Node)) setBagOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [bagOpen]);

  const bagItems = [
    { to: "/cart", label: t("nav.cart"), count: summary.count },
    { to: "/account/wishlist", label: t("nav.wishlist"), count: 0 },
    { to: "/account/likes", label: t("nav.likes"), count: likedSlugs.size },
  ];

  useEffect(() => {
    if (!langOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !langRef.current?.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [langOpen]);

  const links = [
    { to: "/", label: t("nav.home"), end: true },
    { to: "/shop", label: t("nav.shop") },
    { to: "/about", label: t("nav.about") },
    { to: "/collections", label: t("nav.collections") },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "text-xs font-semibold uppercase tracking-wide transition-colors hover:text-cd-gray",
      isActive && "underline underline-offset-8",
    );

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-white">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-8">
        <Link to="/" aria-label="C.Dreams">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-10 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <div ref={langRef} className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1 text-xs font-semibold uppercase"
              aria-label={t("nav.language")}
              aria-haspopup="listbox"
              aria-expanded={langOpen}
            >
              {language === "id" ? "ID" : "EN"}
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            {langOpen && (
              <ul role="listbox" className="absolute right-0 top-full z-50 mt-1 w-36 border border-black/10 bg-white py-1 shadow-lg">
                {([["id", "Indonesia"], ["en", "English"]] as const).map(([code, name]) => (
                  <li key={code} role="option" aria-selected={language === code}>
                    <button
                      type="button"
                      onClick={() => {
                        setLanguage(code);
                        setLangOpen(false);
                      }}
                      className={cn("flex min-h-11 w-full items-center justify-between px-4 text-left text-xs font-semibold uppercase hover:bg-black/5", language === code && "bg-black/5")}
                    >
                      {name}
                      {language === code && <span aria-hidden>✓</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div ref={bagRef} className="relative">
            <button
              type="button"
              onClick={() => setBagOpen((v) => !v)}
              className="flex min-h-11 items-center gap-1 text-xs font-semibold uppercase"
              aria-haspopup="menu"
              aria-expanded={bagOpen}
            >
              {t("nav.cart")}
              {summary.count > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] text-white">
                  {summary.count}
                </span>
              )}
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            {bagOpen && (
              <ul role="menu" className="absolute right-0 top-full z-50 mt-1 w-44 border border-black/10 bg-white py-1 shadow-lg">
                {bagItems.map((it) => (
                  <li key={it.to} role="none">
                    <Link
                      role="menuitem"
                      to={it.to}
                      onClick={() => setBagOpen(false)}
                      className={cn("flex min-h-11 items-center justify-between px-4 text-xs font-semibold uppercase hover:bg-black/5", pathname === it.to && "bg-black/5")}
                    >
                      {it.label}
                      {it.count > 0 && <span className="text-[11px] font-normal text-cd-gray">{it.count}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link
            to={user ? "/account" : "/login"}
            aria-label={t("nav.account")}
            className="flex min-h-11 min-w-11 items-center justify-center"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
            </svg>
          </Link>
          <button
            type="button"
            className="flex min-h-11 min-w-11 items-center justify-center md:hidden"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-black/10 bg-white px-4 py-2 md:hidden">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={(s) => cn(linkClass(s), "flex min-h-11 items-center")}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
