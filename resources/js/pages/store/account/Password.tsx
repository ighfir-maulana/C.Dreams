import { useState } from "react";
import { useTranslation } from "react-i18next";
import { apiMessage, Field, fieldErrors, inputClass, PrimaryButton } from "@/components/store/Field";
import api from "@/lib/api";

const empty = { current_password: "", password: "", password_confirmation: "" };

export default function Password() {
  const { t } = useTranslation("store");
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setStatus(null);
    try {
      await api.post("/account/password", form);
      setForm(empty);
      setStatus({ ok: true, text: t("account.passwordChanged") });
    } catch (err) {
      setErrors(fieldErrors(err));
      setStatus({ ok: false, text: apiMessage(err, t("auth.genericError")) });
    }
  };

  return (
    <form onSubmit={save} className="max-w-md space-y-4">
      <h2 className="text-lg font-bold uppercase">{t("account.password")}</h2>
      <Field label={t("account.currentPassword")} error={errors.current_password}>
        <input type="password" className={inputClass} value={form.current_password} onChange={set("current_password")} autoComplete="current-password" required />
      </Field>
      <Field label={t("account.newPassword")} error={errors.password}>
        <input type="password" className={inputClass} value={form.password} onChange={set("password")} autoComplete="new-password" required />
      </Field>
      <Field label={t("auth.passwordConfirm")} error={errors.password_confirmation}>
        <input type="password" className={inputClass} value={form.password_confirmation} onChange={set("password_confirmation")} autoComplete="new-password" required />
      </Field>
      {status && (
        <p role="status" className={status.ok ? "text-xs text-green-700" : "text-xs text-cd-accent"}>
          {status.text}
        </p>
      )}
      <PrimaryButton type="submit">{t("account.save")}</PrimaryButton>
    </form>
  );
}
