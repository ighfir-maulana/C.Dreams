import { useTranslation } from "react-i18next";
import PageMeta from "@/components/common/PageMeta";

/** Halaman konten statis; teks diambil dari store.json -> pages.<page>.{title,intro,sections[]} */
export default function StaticPage({ page }: { page: "about" | "privacy" | "payment" }) {
  const { t } = useTranslation("store");
  const sections = t(`pages.${page}.sections`, { returnObjects: true }) as { title: string; body: string }[];

  return (
    <>
      <PageMeta title={`${t(`pages.${page}.title`)} | C.Dreams`} description={t(`pages.${page}.intro`)} />
      <div className="mx-auto max-w-[760px] px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-3 text-2xl font-bold uppercase">{t(`pages.${page}.title`)}</h1>
        <p className="mb-8 border-b border-black/20 pb-6 text-sm text-cd-gray">{t(`pages.${page}.intro`)}</p>
        <div className="space-y-6">
          {Array.isArray(sections) &&
            sections.map((s) => (
              <section key={s.title}>
                <h2 className="mb-1 text-sm font-bold uppercase">{s.title}</h2>
                <p className="text-sm leading-relaxed">{s.body}</p>
              </section>
            ))}
        </div>
      </div>
    </>
  );
}
