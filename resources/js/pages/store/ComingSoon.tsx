import { useTranslation } from "react-i18next";
import { Link } from "react-router";

/** Halaman sementara untuk menu yang belum dibangun (Fase berikutnya). */
export default function ComingSoon({ title }: { title: string }) {
  const { t } = useTranslation("store");
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="mb-2 text-2xl font-bold uppercase">{title}</h1>
      <p className="mb-1 text-xs font-semibold uppercase text-cd-accent">{t("common.comingSoon")}</p>
      <p className="mb-8 text-sm text-cd-gray">{t("common.comingSoonText")}</p>
      <Link to="/shop" className="inline-flex min-h-11 items-center bg-black px-8 text-xs font-semibold uppercase text-white">
        {t("common.backToShop")}
      </Link>
    </div>
  );
}
