import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { apiMessage, Field, fieldErrors, inputClass, PrimaryButton } from "@/components/store/Field";
import { useAuth } from "@/store/auth";

/** Halaman Login (mode="login") dan Sign up (mode="register") pembeli, sesuai Figma. */
export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { t } = useTranslation("store");
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [form, setForm] = useState({ name: "", email: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  const destination = (admin: boolean) => (admin ? "/admin" : from ?? "/");

  if (user) return <Navigate to={destination(["admin", "superadmin"].includes(user.role?.slug ?? ""))} replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage("");
    try {
      const u = isLogin
        ? await login(form.email, form.password)
        : await register({ ...form, name: form.name || form.email.split("@")[0] });
      navigate(destination(["admin", "superadmin"].includes(u.role?.slug ?? "")), { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage(apiMessage(err, t("auth.genericError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageMeta title={`${isLogin ? "Login" : "Sign up"} | C.Dreams`} description="C.Dreams account" />
      <div className="mx-auto flex max-w-md flex-col px-4 py-12 md:py-20">
        <p className="text-xs font-semibold uppercase text-cd-gray">
          {isLogin ? t("auth.existingMember") : t("auth.becomeMember")}
        </p>
        <h1 className="mb-8 text-3xl font-bold">{isLogin ? t("auth.welcomeBack") : t("auth.welcome")}</h1>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {!isLogin && (
            <Field label={t("auth.name")} error={errors.name}>
              <input className={inputClass} value={form.name} onChange={set("name")} autoComplete="name" />
            </Field>
          )}
          <Field label={t("auth.email")} error={errors.email}>
            <input type="email" className={inputClass} value={form.email} onChange={set("email")} autoComplete="email" required />
          </Field>
          <Field label={t("auth.password")} error={errors.password}>
            <input
              type="password"
              className={inputClass}
              value={form.password}
              onChange={set("password")}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
            />
          </Field>
          {!isLogin && (
            <Field label={t("auth.passwordConfirm")} error={errors.password_confirmation}>
              <input
                type="password"
                className={inputClass}
                value={form.password_confirmation}
                onChange={set("password_confirmation")}
                autoComplete="new-password"
                required
              />
            </Field>
          )}

          {isLogin && (
            <p className="text-right text-xs">
              <Link to="/forgot-password" className="underline">{t("auth.forgot")}</Link>
            </p>
          )}

          {message && Object.keys(errors).length === 0 && (
            <p role="alert" className="text-xs text-cd-accent">
              {message}
            </p>
          )}

          <PrimaryButton type="submit" disabled={busy} className="w-full">
            {isLogin ? t("nav.login") : t("nav.register")}
          </PrimaryButton>
        </form>

        <p className="mt-6 text-center text-xs">
          {isLogin ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
          <Link to={isLogin ? "/register" : "/login"} state={location.state} className="font-semibold underline">
            {isLogin ? t("auth.registerNow") : t("nav.login")}
          </Link>
        </p>
      </div>
    </>
  );
}
