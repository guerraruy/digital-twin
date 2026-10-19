import * as rootParams from "next/root-params";
import { notFound } from "next/navigation";
import { getRequestConfig } from "next-intl/server";
import { isLocale } from "./routing";

const messages = {
  "en-US": () => import("../messages/en-US.json"),
  "it-IT": () => import("../messages/it-IT.json"),
  "pt-BR": () => import("../messages/pt-BR.json"),
};

export default getRequestConfig(async ({ locale: override }) => {
  const locale = override ?? (await rootParams.locale());
  if (!isLocale(locale)) notFound();
  return { locale, messages: (await messages[locale]()).default };
});
