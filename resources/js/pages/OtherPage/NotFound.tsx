import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import PageMeta from "@/components/common/PageMeta";

export default function NotFound() {
  const { t } = useTranslation("admin");
  return (
    <>
      <PageMeta title={`404 | C.Dreams`} description={t("notFound.title")} />
      <div className="flex min-h-screen flex-col items-center justify-center bg-white p-6 text-center text-black">
        <p className="text-7xl font-bold italic">404</p>
        <h1 className="mt-4 text-xl font-bold uppercase">{t("notFound.title")}</h1>
        <p className="mt-2 mb-8 text-sm text-gray-500">{t("notFound.text")}</p>
        <Link to="/" className="inline-flex min-h-12 items-center bg-black px-8 text-xs font-semibold uppercase text-white hover:bg-neutral-800">
          {t("notFound.back")}
        </Link>
      </div>
    </>
  );
}
