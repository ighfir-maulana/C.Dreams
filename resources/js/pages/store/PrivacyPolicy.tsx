import { useTranslation } from "react-i18next";
import PageMeta from "@/components/common/PageMeta";

type Group = { title: string; items: string[] };
type Section = { title: string; body: string; groups?: Group[] };

/** Kebijakan Privasi: teks dari store.json -> privacyPage (ID/EN). */
export default function PrivacyPolicy() {
  const { t } = useTranslation("store");
  const sections = t("privacyPage.sections", { returnObjects: true }) as Section[];

  return (
    <>
      <PageMeta title={`${t("privacyPage.title")} | C.Dreams`} description={t("privacyPage.intro")} />
      <article className="mx-auto max-w-[760px] px-6 py-12 md:px-10 md:py-16">
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{t("privacyPage.title")}</h1>
        <p className="mt-5 text-base leading-7 text-black/75">{t("privacyPage.intro")}</p>

        {Array.isArray(sections) &&
          sections.map((s) => (
            <section key={s.title} className="mt-10 border-t border-black/10 pt-8">
              <h2 className="text-xl font-bold md:text-2xl">{s.title}</h2>
              <p className="mt-3 text-base leading-7 text-black/75">{s.body}</p>
              {s.groups && (
                <ul className="mt-6 space-y-6">
                  {s.groups.map((g) => (
                    <li key={g.title}>
                      <h3 className="text-base font-semibold">{g.title}</h3>
                      <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-7 text-black/75 marker:text-black/30">
                        {g.items.map((it) => (
                          <li key={it}>{it}</li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
      </article>
    </>
  );
}
