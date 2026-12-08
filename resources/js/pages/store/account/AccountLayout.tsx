import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "@/store/auth";
import { cn } from "@/utils";

export default function AccountLayout() {
  const { t } = useTranslation("store");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: "/account", label: t("account.profile"), end: true },
    { to: "/account/password", label: t("account.password") },
    { to: "/account/addresses", label: t("account.addresses") },
    { to: "/account/orders", label: t("account.orders") },
    { to: "/account/likes", label: t("nav.likes") },
    { to: "/account/wishlist", label: t("nav.wishlist") },
  ];

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 md:px-8 md:py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-black/20 pb-4">
        <div>
          <h1 className="text-2xl font-bold uppercase">{t("nav.account")}</h1>
          <p className="text-xs text-cd-gray">{user?.email}</p>
        </div>
        <button
          className="min-h-11 text-xs font-semibold uppercase underline"
          onClick={async () => {
            await logout();
            navigate("/", { replace: true });
          }}
        >
          {t("account.logout")}
        </button>
      </div>

      <div className="grid gap-8 md:grid-cols-[200px_1fr]">
        <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Account">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  "flex min-h-11 shrink-0 items-center whitespace-nowrap px-3 text-xs font-semibold uppercase",
                  isActive ? "bg-black text-white" : "hover:bg-cd-bg",
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
