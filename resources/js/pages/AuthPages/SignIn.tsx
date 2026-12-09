import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { useLanguage } from "@/context/LanguageContext";
import api from "@/lib/api";
import { setToken } from "@/lib/auth";
import { cn } from "@/utils";

const field =
  "h-11 w-full border border-black/30 bg-white px-3 text-sm text-black focus:border-black focus:outline-none dark:bg-white";

/** Login admin, memakai bahasa visual toko C.Dreams (hitam-putih, huruf kapital). */
export default function SignIn() {
  const { t } = useTranslation("admin");
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/login", { email, password });
      localStorage.setItem("token", data.access_token);
      setToken(data.access_token);
      navigate("/admin");
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? t("auth.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageMeta title={`${t("auth.title")} | C.Dreams`} description={t("auth.subtitle")} />
      <div className="grid min-h-screen bg-white text-black lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-black lg:block">
          <img src="/images/hero.webp" alt="" className="absolute inset-0 size-full object-cover object-[60%_center] opacity-90" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
          <div className="relative flex h-full flex-col justify-between p-10 text-white">
            <span className="text-2xl font-bold italic tracking-tight">C.Dreams</span>
            <p className="max-w-sm text-3xl font-bold uppercase leading-tight">{t("auth.tagline")}</p>
          </div>
        </div>

        <div className="flex flex-col px-6 py-6 sm:px-12">
          <div className="flex items-center justify-between">
            <Link to="/" className="text-xs font-semibold uppercase underline-offset-4 hover:underline">
              {t("auth.backToStore")}
            </Link>
            <div className="flex gap-1" role="group" aria-label="Language">
              {(["id", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLanguage(l)}
                  aria-pressed={language === l}
                  className={cn("min-h-11 min-w-11 text-xs font-semibold uppercase", language === l ? "underline underline-offset-8" : "text-gray-500")}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
            <span className="mb-8 text-2xl font-bold italic tracking-tight lg:hidden">C.Dreams</span>
            <h1 className="mb-1 text-3xl font-bold uppercase">{t("auth.title")}</h1>
            <p className="mb-8 text-sm text-gray-500">{t("auth.subtitle")}</p>

            <form onSubmit={submit} className="space-y-4" noValidate>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase">{t("auth.email")}</span>
                <input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase">{t("auth.password")}</span>
                <div className="relative">
                  <input type={show ? "text" : "password"} className={`${field} pr-20`} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                  <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? t("auth.hide") : t("auth.show")} className="absolute right-0 top-0 flex h-11 items-center px-3 text-xs font-semibold uppercase">
                    {show ? "Hide" : "Show"}
                  </button>
                </div>
              </label>
              {error && (
                <p role="alert" className="text-xs text-red-600">
                  {error}
                </p>
              )}
              <button disabled={busy} className="min-h-12 w-full bg-black px-8 text-xs font-semibold uppercase text-white hover:bg-neutral-800 disabled:opacity-50">
                {busy ? t("auth.submitting") : t("auth.submit")}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
