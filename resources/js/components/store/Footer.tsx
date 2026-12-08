import { useTranslation } from "react-i18next";
import { Link } from "react-router";

export default function Footer() {
  const { t } = useTranslation("store");

  const col = (title: string, items: { to: string; label: string }[]) => (
    <div>
      <h3 className="mb-3 text-sm font-bold uppercase">{title}</h3>
      <ul className="space-y-2 text-xs text-white/80">
        {items.map((i) => (
          <li key={i.to + i.label}>
            <Link to={i.to} className="inline-flex min-h-6 items-center hover:text-white">
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="bg-black text-white">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-8 px-4 py-10 md:grid-cols-4 md:px-8">
        {col(t("footer.help"), [
          { to: "/faq", label: t("footer.faq") },
          { to: "/help/payment", label: t("footer.payment") },
          { to: "/privacy-policy", label: t("footer.privacy") },
        ])}
        {col(t("footer.customer"), [
          { to: "/vouchers", label: t("footer.voucher") },
          { to: "/track-order", label: t("footer.trackOrders") },
        ])}
        {col(t("footer.products"), [
          { to: "/shop?category=apparel", label: t("footer.apparel") },
          { to: "/shop?category=accessories", label: t("footer.accessories") },
        ])}
        <div>
          <h3 className="mb-3 text-sm font-bold uppercase">C.Dreams</h3>
          <p className="mb-1 text-xs font-semibold">{t("footer.followUs")}</p>
          <p className="mb-3 text-xs text-white/80">Instagram · TikTok · YouTube</p>
          <p className="mb-1 text-xs font-semibold">{t("footer.contactUs")}</p>
          <p className="text-xs text-white/80">+62 888-3699-500</p>
          <p className="break-all text-xs text-white/80">partnership@c.dreams.co.id</p>
        </div>
      </div>
    </footer>
  );
}
