import { useTranslation } from "react-i18next";
import { Link } from "react-router";

interface BreadcrumbProps {
  pageTitle: string;
}

/** Judul halaman admin dengan breadcrumb di atasnya (rata kiri). */
const PageBreadcrumb: React.FC<BreadcrumbProps> = ({ pageTitle }) => {
  const { t } = useTranslation("admin");
  return (
    <div className="mb-6">
      <nav aria-label="Breadcrumb" className="mb-1">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-gray-500">
          <li>
            <Link className="hover:text-gray-900" to="/admin">
              {t("nav.dashboard")}
            </Link>
          </li>
          <li aria-hidden="true">
            <svg className="stroke-current" width="16" height="16" viewBox="0 0 17 16" fill="none">
              <path d="M6.0765 12.667L10.2432 8.50033L6.0765 4.33366" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </li>
          <li aria-current="page" className="text-gray-800">
            {pageTitle}
          </li>
        </ol>
      </nav>
      <h2 className="text-xl font-semibold text-gray-800">{pageTitle}</h2>
    </div>
  );
};

export default PageBreadcrumb;
