import type { Locale } from "./routing";

const locationNames = {
  "en-US": {
    turin: "Turin, Italy",
    us: "United States",
    brazil: "Brazil",
    remote: "Remote",
    employer: "Employer location",
  },
  "it-IT": {
    turin: "Torino, Italia",
    us: "Stati Uniti",
    brazil: "Brasile",
    remote: "Da remoto",
    employer: "Sede dell’azienda",
  },
  "pt-BR": {
    turin: "Turim, Itália",
    us: "Estados Unidos",
    brazil: "Brasil",
    remote: "Remoto",
    employer: "Local da empresa",
  },
};

const usEmployers = new Set([
  "Santa Clara, CA",
  "Birmingham, AL",
  "Chicago, IL",
]);

export function residenceLabel(location: string, locale: Locale) {
  return location === "Turin, Italy" ? locationNames[locale].turin : location;
}

export function employmentLocation(location: string, locale: Locale) {
  const names = locationNames[locale];
  const prefix = "Remote | ";
  const remote = location.startsWith(prefix);
  const city = remote ? location.slice(prefix.length) : location;
  const place = usEmployers.has(city)
    ? `${city}, ${names.us}`
    : city === "São Paulo, Brazil"
      ? `São Paulo, ${names.brazil}`
      : city;
  return {
    place,
    remote: remote ? names.remote : undefined,
    employer: names.employer,
  };
}
