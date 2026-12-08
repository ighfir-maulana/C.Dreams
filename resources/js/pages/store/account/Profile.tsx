import { useState } from "react";
import { useTranslation } from "react-i18next";
import { apiMessage, Field, fieldErrors, inputClass, PrimaryButton } from "@/components/store/Field";
import api from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth, type AuthUser } from "@/store/auth";

export default function Profile() {
  const { t } = useTranslation("store");
  const { user, setUser } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setStatus(null);
    try {
      const { data } = await api.patch<AuthUser>("/account", { name, phone: phone || null, locale: language });
      setUser({ ...user!, ...data, role: user!.role });
      setStatus({ ok: true, text: t("account.saved") });
    } catch (err) {
      setErrors(fieldErrors(err));
      setStatus({ ok: false, text: apiMessage(err, t("auth.genericError")) });
    }
  };

  return (
    <form onSubmit={save} className="max-w-md space-y-4">
      <h2 className="text-lg font-bold uppercase">{t("account.profile")}</h2>
      <Field label={t("auth.email")}>
        <input className={inputClass} value={user?.email ?? ""} disabled />
      </Field>
      <Field label={t("auth.name")} error={errors.name}>
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label={t("account.phone")} error={errors.phone}>
        <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
      </Field>
      <Field label={t("account.language")}>
        <select className={inputClass} value={language} onChange={(e) => setLanguage(e.target.value as "en" | "id")}>
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </select>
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
