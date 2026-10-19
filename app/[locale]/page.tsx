import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("Shell");
  return (
    <main id="main">
      <h1>Digital Twin CV/Portfolio</h1>
      <p>{t("preparing")}</p>
    </main>
  );
}
