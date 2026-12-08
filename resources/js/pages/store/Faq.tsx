import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import PageMeta from "@/components/common/PageMeta";
import api from "@/lib/api";

export default function Faq() {
  const { t, i18n } = useTranslation("store");
  const [rows, setRows] = useState<{ question: string; answer: string }[] | null>(null);

  useEffect(() => {
    api.get<{ data: { question: string; answer: string }[] }>("/faqs", { params: { lang: i18n.language } }).then((r) => setRows(r.data.data));
  }, [i18n.language]);

  return (
    <>
      <PageMeta title="FAQ | C.Dreams" description="FAQ" />
      <div className="mx-auto max-w-[760px] px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-6 border-b border-black/20 pb-4 text-2xl font-bold uppercase">{t("footer.faq")}</h1>
        {rows === null ? (
          <div className="h-32 animate-pulse bg-cd-bg" />
        ) : (
          <div className="divide-y divide-black/10">
            {rows.map((r) => (
              <details key={r.question} className="group py-1">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between text-sm font-bold">
                  {r.question}
                  <span className="ml-3 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-sm text-cd-gray">{r.answer}</p>
              </details>
            ))}
          </div>
        )}
        <p className="mt-8 text-xs text-cd-gray">{t("faq.more")}</p>
      </div>
    </>
  );
}
