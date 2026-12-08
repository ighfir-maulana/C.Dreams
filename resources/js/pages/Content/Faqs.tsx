import { useTranslation } from "react-i18next";
import CrudPage from "@/components/admin/CrudPage";

interface Row {
  uuid: string;
  question: string;
  answer: string;
  question_en: string | null;
  answer_en: string | null;
  sort_order: number;
  is_active: boolean;
}

export default function Faqs() {
  const { t } = useTranslation("admin");
  return (
    <CrudPage<Row>
      title={t("faqs.title")}
      endpoint="/admin/faqs"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("faqs.search")}
      defaultSort="sort_order"
      defaultDir="asc"
      deleteLabel={(r) => r.question}
      blank={{ question: "", answer: "", question_en: "", answer_en: "", sort_order: 0, is_active: true }}
      columns={[
        { key: "question", header: t("faqs.question"), render: (r) => <span className="font-medium text-gray-800 dark:text-white/90">{r.question}</span> },
        { key: "sort", header: t("common.order"), className: "w-24", render: (r) => r.sort_order },
        { key: "status", header: t("common.status"), className: "w-28", render: (r) => (r.is_active ? t("common.active") : t("common.inactive")) },
      ]}
      fields={[
        { name: "question", label: t("faqs.question"), type: "text", required: true },
        { name: "answer", label: t("faqs.answer"), type: "textarea", required: true },
        { name: "question_en", label: t("faqs.questionEn"), type: "text", hint: t("faqs.enHint") },
        { name: "answer_en", label: t("faqs.answerEn"), type: "textarea" },
        { name: "sort_order", label: t("common.order"), type: "number", className: "sm:col-span-1" },
        { name: "is_active", label: t("common.active"), type: "checkbox", className: "sm:col-span-1 self-end pb-3" },
      ]}
    />
  );
}
