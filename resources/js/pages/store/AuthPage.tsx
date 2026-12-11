import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { apiMessage, fieldErrors } from "@/components/store/Field";
import { useAuth } from "@/store/auth";
import { cn } from "@/utils";

const isAdminRole = (slug?: string | null) => ["admin", "superadmin"].includes(slug ?? "");

/**
 * Satu halaman masuk untuk semua akun (pembeli dan admin), sesuai desain Figma.
 * Setelah login, admin diarahkan ke /admin, pembeli kembali ke halaman asal.
 */
export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { t } = useTranslation("store");
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const isLogin = mode === "login";

  const [form, setForm] = useState({ email: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const destination = (admin: boolean) => (admin ? (from?.startsWith("/admin") ? from : "/admin") : from && !from.startsWith("/admin") ? from : "/");

  if (user) return <Navigate to={destination(isAdminRole(user.role?.slug))} replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage("");
    try {
      const u = isLogin
        ? await login(form.email, form.password)
        : await register({ ...form, name: form.email.split("@")[0] });
      navigate(destination(isAdminRole(u.role?.slug)), { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage(apiMessage(err, t("auth.genericError")));
    } finally {
      setBusy(false);
    }
  };

  const photo = (
    <div className={cn("relative hidden min-h-[760px] overflow-hidden bg-black lg:block", isLogin ? "lg:order-2" : "lg:order-1")}>
      <img
        src={isLogin ? "/images/auth-login.webp" : "/images/auth-register.webp"}
        alt=""
        className={cn("absolute inset-0 size-full object-cover", isLogin ? "object-[center_35%]" : "object-left")}
      />
    </div>
  );

  return (
    <>
      <PageMeta title={`${isLogin ? "Login" : "Sign up"} | C.Dreams`} description="C.Dreams account" />
      <section className="grid lg:grid-cols-2">
        {photo}
        <div className={cn("flex items-center px-6 py-14 sm:px-12 lg:px-16 lg:py-20", isLogin ? "lg:order-1" : "lg:order-2")}>
          <div className="w-full max-w-xl">
            <h1 className="text-4xl font-bold leading-none tracking-tight sm:text-5xl xl:text-6xl">
              {(isLogin ? t("auth.existingMember") : t("auth.becomeMember")).split(" ").map((w, i) => (
                <span key={i} className="block">
                  {w}
                </span>
              ))}
            </h1>
            <p className="mt-4 text-xl text-black/70 sm:text-2xl">{isLogin ? t("auth.welcomeBack") : t("auth.welcome")}</p>

            <form onSubmit={submit} className="mt-10 space-y-7" noValidate>
              <UnderlineField label={t("auth.email")} error={errors.email}>
                <input type="email" value={form.email} onChange={set("email")} autoComplete="email" placeholder="nama@email.com" required className={lineInput} />
              </UnderlineField>
              <UnderlineField label={t("auth.password")} error={errors.password}>
                <PasswordInput value={form.password} onChange={set("password")} autoComplete={isLogin ? "current-password" : "new-password"} />
              </UnderlineField>
              {!isLogin && (
                <UnderlineField label={t("auth.passwordConfirm")} error={errors.password_confirmation}>
                  <PasswordInput value={form.password_confirmation} onChange={set("password_confirmation")} autoComplete="new-password" />
                </UnderlineField>
              )}

              {isLogin && (
                <p className="-mt-3 text-right text-sm">
                  <Link to="/forgot-password" className="underline underline-offset-4">
                    {t("auth.forgot")}
                  </Link>
                </p>
              )}

              {message && Object.keys(errors).length === 0 && (
                <p role="alert" className="text-sm text-cd-accent">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="h-12 w-full bg-[#1f1f1f] text-base font-semibold text-white transition hover:bg-black disabled:opacity-60"
              >
                {busy ? "..." : isLogin ? "Login" : t("nav.register")}
              </button>
            </form>

            <p className="mt-8 text-sm sm:text-base">
              {isLogin ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
              <Link to={isLogin ? "/register" : "/login"} state={location.state} className="font-bold hover:underline">
                {isLogin ? t("auth.registerNow") : t("auth.loginNow")}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

const lineInput =
  "h-11 w-full border-0 border-b-2 border-black bg-transparent px-0 text-base placeholder:text-black/40 focus:border-black focus:outline-none focus:ring-0";

function UnderlineField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-cd-accent">{error}</span>}
    </label>
  );
}

function PasswordInput(props: { value: string; onChange: React.ChangeEventHandler<HTMLInputElement>; autoComplete: string }) {
  const { t } = useTranslation("store");
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} required placeholder="••••••••" className={`${lineInput} pr-12`} {...props} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}
        title={show ? t("auth.hidePassword") : t("auth.showPassword")}
        className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center text-black/50 hover:text-black"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {show && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  );
}
