import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enCommon from "../locales/en/common.json";
import enAdmin from "../locales/en/admin.json";
import enStore from "../locales/en/store.json";
import idCommon from "../locales/id/common.json";
import idAdmin from "../locales/id/admin.json";
import idStore from "../locales/id/store.json";

export const resources = {
  en: {
    common: enCommon,
    store: enStore,
    admin: enAdmin,
  },
  id: {
    common: idCommon,
    store: idStore,
    admin: idAdmin,
  },
} as const;

export const defaultNS = "common";
export const fallbackLng = "en";
export const defaultLng = "id"; // bahasa awal bila pengguna belum memilih

const savedLng =
  typeof window !== "undefined"
    ? localStorage.getItem("i18nextLng") || localStorage.getItem("language")
    : null;
const browserLng =
  typeof window !== "undefined"
    ? navigator.language.split("-")[0]
    : fallbackLng;
const initialLng =
  savedLng ||
  (resources[browserLng as keyof typeof resources] ? browserLng : defaultLng);

i18n.use(initReactI18next).init({
  resources,
  lng: initialLng,
  fallbackLng,
  defaultNS,
  ns: ["common", "store", "admin"],
  interpolation: {
    escapeValue: false, // React already escapes values
    prefix: "{",
    suffix: "}",
  },
});

export default i18n;
