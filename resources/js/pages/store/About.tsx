import { useTranslation } from "react-i18next";
import PageMeta from "@/components/common/PageMeta";

/** Halaman About sesuai desain Figma: headline besar, manifesto, foto lebar, lalu "The Ethos". */
export default function About() {
  const { t } = useTranslation("store");
  const items = t("aboutPage.items", { returnObjects: true }) as { label: string; text: string }[];

  return (
    <>
      <PageMeta title={`${t("aboutPage.title")} | C.Dreams`} description={t("aboutPage.manifesto")} />

      {/* Hero teks */}
      <section className="mx-auto max-w-[1100px] px-6 pb-16 pt-12 md:px-10 md:pb-24 md:pt-20">
        <h1 className="max-w-[12ch] text-5xl font-bold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
          {t("aboutPage.headline")}
        </h1>
        <div className="mt-10 max-w-3xl border-t-2 border-black/40 pt-6 md:mt-12">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
            <p className="max-w-md text-sm font-medium uppercase leading-relaxed tracking-wide">
              {t("aboutPage.manifesto")}
            </p>
            <p className="shrink-0 text-xs font-semibold uppercase tracking-wider text-cd-accent">
              {t("aboutPage.meta")}
            </p>
          </div>
        </div>
      </section>

      {/* Foto lebar */}
      <img
        src="/images/about-hero.webp"
        alt={t("aboutPage.imageAlt")}
        className="aspect-[4/3] w-full object-cover md:aspect-[16/9] lg:aspect-[2/1]"
        loading="lazy"
      />

      {/* The Ethos */}
      <section className="mx-auto grid max-w-[1440px] gap-12 px-6 py-16 md:px-10 md:py-24 lg:grid-cols-[1fr_2fr] lg:items-center">
        <div>
          <h2 className="max-w-[6ch] text-3xl font-bold uppercase leading-tight md:text-4xl">{t("aboutPage.ethos")}</h2>
          <span className="mt-4 block h-2 w-16 bg-cd-accent" aria-hidden="true" />
        </div>
        <ol className="space-y-10">
          {Array.isArray(items) &&
            items.map((it) => (
              <li key={it.label} className="border-l-2 border-black pl-6 md:pl-8">
                <p className="text-xs font-semibold uppercase tracking-wide text-cd-accent">{it.label}</p>
                <p className="mt-2 text-base font-semibold leading-relaxed md:text-xl md:leading-relaxed">{it.text}</p>
              </li>
            ))}
        </ol>
      </section>
    </>
  );
}
