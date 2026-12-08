import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { apiMessage, Field, fieldErrors, inputClass, PrimaryButton } from "@/components/store/Field";
import api from "@/lib/api";

/** Lupa password (mode="forgot") dan atur ulang lewat tautan email (mode="reset"). */
export default function PasswordReset({ mode }: { mode: "forgot" | "reset" }) {
  const { t } = useTranslation("store");
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: params.get("email") ?? "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const forgot = mode === "forgot";

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage("");
    try {
      if (forgot) await api.post("/forgot-password", { email: form.email });
      else await api.post("/reset-password", { ...form, token: params.get("token") ?? "" });
      setDone(true);
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage(apiMessage(err, t("auth.genericError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageMeta title={`${t(forgot ? "auth.forgotTitle" : "auth.resetTitle")} | C.Dreams`} description="C.Dreams account" />
      <div className="mx-auto flex max-w-md flex-col px-4 py-12 md:py-20">
        <h1 className="mb-2 text-3xl font-bold">{t(forgot ? "auth.forgotTitle" : "auth.resetTitle")}</h1>
        <p className="mb-8 text-sm text-cd-gray">{t(forgot ? "auth.forgotText" : "auth.resetText")}</p>

        {done ? (
          <div role="status" className="space-y-4 text-sm">
            <p>{t(forgot ? "auth.forgotSent" : "auth.resetDone")}</p>
            <Link to="/login" className="font-semibold underline">{t("nav.login")}</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label={t("auth.email")} error={errors.email}>
              <input type="email" className={inputClass} value={form.email} onChange={set("email")} autoComplete="email" required />
            </Field>
            {!forgot && (
              <>
                <Field label={t("auth.newPassword")} error={errors.password}>
                  <input type="password" className={inputClass} value={form.password} onChange={set("password")} autoComplete="new-password" required />
                </Field>
                <Field label={t("auth.passwordConfirm")} error={errors.password_confirmation}>
                  <input type="password" className={inputClass} value={form.password_confirmation} onChange={set("password_confirmation")} autoComplete="new-password" required />
                </Field>
              </>
            )}
            {message && Object.keys(errors).length === 0 && <p role="alert" className="text-xs text-cd-accent">{message}</p>}
            <PrimaryButton type="submit" disabled={busy} className="w-full">
              {t(forgot ? "auth.sendLink" : "auth.resetSubmit")}
            </PrimaryButton>
            <p className="text-center text-xs">
              <Link to="/login" className="font-semibold underline">{t("nav.login")}</Link>
            </p>
          </form>
        )}
      </div>
    </>
  );
}
