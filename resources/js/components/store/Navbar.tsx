import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/store/auth";
import { useCart } from "@/store/cart";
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

  useEffect(() => setOpen(false), [pathname]);

  const links = [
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
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setLanguage(language === "id" ? "en" : "id")}
            className="min-h-11 min-w-11 text-xs font-semibold uppercase"
            aria-label="Change language"
          >
            {language === "id" ? "ID" : "EN"}
          </button>
          <Link
            to="/cart"
            className="flex min-h-11 items-center text-xs font-semibold uppercase"
          >
            {t("nav.cart")}
            {summary.count > 0 && (
              <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] text-white">
                {summary.count}
              </span>
            )}
          </Link>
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
