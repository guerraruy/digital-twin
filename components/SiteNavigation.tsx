"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "../i18n/routing";
import HeaderDisclosure from "./HeaderDisclosure";
import Icon from "./Icon";

export type NavigationLabels = {
  home: string;
  cv: string;
  courses: string;
  projects?: string;
  navigation: string;
};

export default function SiteNavigation({
  locale,
  labels,
  mobile = false,
}: {
  locale: Locale;
  labels: NavigationLabels;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const links = [
    "",
    ...(labels.projects ? ["#projects"] : []),
    "/cv",
    "/courses",
  ].map((suffix) => {
    const href = `/${locale}${suffix}`;
    // Native fragments scroll again even when the URL already has this hash.
    if (suffix === "#projects" && pathname === `/${locale}`) {
      return (
        <a key={href} href={suffix}>
          {labels.projects}
        </a>
      );
    }
    const current =
      pathname === href
        ? "page"
        : (suffix === "#projects" &&
              pathname?.startsWith(`/${locale}/projects/`)) ||
            (suffix && pathname?.startsWith(href + "/"))
          ? "location"
          : undefined;
    return (
      <Link key={href} href={href} aria-current={current || undefined}>
        {suffix === "/cv"
          ? labels.cv
          : suffix === "/courses"
            ? labels.courses
            : suffix === "#projects"
              ? labels.projects
              : labels.home}
      </Link>
    );
  });
  const nav = (
    <nav
      aria-label={labels.navigation}
      className={mobile ? "mobile-navigation" : "primary-nav"}
    >
      {links}
    </nav>
  );
  return mobile ? (
    <HeaderDisclosure label={labels.navigation} trigger={<Icon name="menu" />}>
      {nav}
    </HeaderDisclosure>
  ) : (
    nav
  );
}
