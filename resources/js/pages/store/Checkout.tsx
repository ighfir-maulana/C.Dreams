import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { apiMessage, fieldErrors, inputClass, PrimaryButton } from "@/components/store/Field";
import { ItemRows, TotalsBox } from "@/components/store/OrderParts";
import api from "@/lib/api";
import { useCart } from "@/store/cart";
import type { BuyNow, CheckoutPreview, OrderData } from "@/store/orders";
import { cn } from "@/utils";

interface AddressRow {
  uuid: string;
  label: string;
  recipient_name: string;
  phone: string;
  is_default: boolean;
  full_address: string;
}

export default function Checkout() {
  const { t } = useTranslation("store");
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useCart();
  const buyNow = (location.state as { buyNow?: BuyNow } | null)?.buyNow;

  const [addresses, setAddresses] = useState<AddressRow[] | null>(null);
  const [addressUuid, setAddressUuid] = useState("");
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [error, setError] = useState("");
  const [voucherInput, setVoucherInput] = useState("");
  const [voucher, setVoucher] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const [busy, setBusy] = useState(false);

  const body = useMemo(() => ({ voucher_code: voucher || undefined, buy_now: buyNow }), [voucher, buyNow]);

  useEffect(() => {
    api.get<{ data: AddressRow[] }>("/addresses").then((r) => {
      setAddresses(r.data.data);
      const def = r.data.data.find((a) => a.is_default) ?? r.data.data[0];
      if (def) setAddressUuid(def.uuid);
    });
  }, []);

  useEffect(() => {
    api
      .post<{ data: CheckoutPreview }>("/checkout/preview", body)
      .then((r) => {
        setPreview(r.data.data);
        setVoucherError("");
        setError("");
      })
      .catch((e) => {
        const fe = fieldErrors(e);
        if (fe.voucher_code) {
          setVoucherError(fe.voucher_code);
          setVoucher("");
        } else {
          setError(fe.items ?? apiMessage(e, t("auth.genericError")));
          setPreview(null);
        }
      });
  }, [body, t]);

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post<{ data: OrderData }>("/checkout", { ...body, address_uuid: addressUuid });
      await refresh();
      navigate(`/payment/${data.data.invoice}`, { replace: true });
    } catch (e) {
      const fe = fieldErrors(e);
      setError(fe.items ?? fe.voucher_code ?? apiMessage(e, t("auth.genericError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageMeta title="Checkout | C.Dreams" description="Checkout" />
      <div className="mx-auto max-w-[1100px] px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-6 border-b border-black/20 pb-4 text-2xl font-bold uppercase">{t("checkout.title")}</h1>

        {error && (
          <div role="alert" className="mb-6 text-sm text-cd-accent">
            {error}{" "}
            <Link to="/cart" className="underline">
              {t("checkout.backToCart")}
            </Link>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-8">
            <section>
              <h2 className="mb-3 text-sm font-bold uppercase">{t("checkout.address")}</h2>
              {addresses === null ? (
                <div className="h-24 animate-pulse bg-cd-bg" />
              ) : addresses.length === 0 ? (
                <div className="border border-dashed border-black/30 p-6 text-sm">
                  <p className="mb-3">{t("checkout.noAddress")}</p>
                  <Link to="/account/addresses" className="inline-flex min-h-11 items-center bg-black px-6 text-xs font-semibold uppercase text-white">
                    {t("checkout.addAddress")}
                  </Link>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    {addresses.map((a) => (
                      <li key={a.uuid}>
                        <label className={cn("flex cursor-pointer gap-3 border p-4 text-sm", addressUuid === a.uuid ? "border-black" : "border-black/20")}>
                          <input type="radio" name="address" className="mt-1 accent-black" checked={addressUuid === a.uuid} onChange={() => setAddressUuid(a.uuid)} />
                          <span>
                            <span className="block font-bold">
                              {a.label} · {a.recipient_name} · {a.phone}
                            </span>
                            <span className="block text-cd-gray">{a.full_address}</span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <Link to="/account/addresses" className="mt-3 inline-block min-h-11 py-3 text-xs underline">
                    {t("checkout.manageAddresses")}
                  </Link>
                </>
              )}
            </section>

            <section>
              <h2 className="mb-3 text-sm font-bold uppercase">{t("checkout.items")}</h2>
              {preview ? <ItemRows items={preview.items} /> : <div className="h-24 animate-pulse bg-cd-bg" />}
            </section>
          </div>

          <aside className="h-fit space-y-5 border border-black/20 p-5 lg:sticky lg:top-24">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setVoucherError("");
                setVoucher(voucherInput.trim().toUpperCase());
              }}
            >
              <label className="mb-1 block text-xs font-semibold uppercase" htmlFor="voucher">
                {t("cart.voucher")}
              </label>
              <div className="flex gap-2">
                <input id="voucher" className={inputClass} value={voucherInput} onChange={(e) => setVoucherInput(e.target.value)} placeholder="WELCOME10" />
                <button className="min-h-11 shrink-0 border border-black px-4 text-xs font-semibold uppercase">{t("cart.apply")}</button>
              </div>
              {voucherError && <p className="mt-1 text-xs text-cd-accent">{voucherError}</p>}
              {voucher && !voucherError && preview?.voucher_code && <p className="mt-1 text-xs">{t("checkout.voucherApplied", { code: preview.voucher_code })}</p>}
            </form>

            {preview && <TotalsBox o={preview} />}

            <PrimaryButton className="w-full" disabled={busy || !preview || !addressUuid} onClick={pay}>
              {busy ? "…" : t("checkout.pay")}
            </PrimaryButton>
          </aside>
        </div>
      </div>
    </>
  );
}
