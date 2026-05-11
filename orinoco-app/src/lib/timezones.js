// Curated timezone list for the Settings picker.
// The full IANA list has ~400 entries — too many for a flat dropdown. This
// covers Luxembourg's launch market (EU heavy) plus the main international
// hubs a player might travel to or live in.
//
// Detected timezone (from Intl.DateTimeFormat().resolvedOptions().timeZone)
// is shown above the picker; if it's not in this list we still display it
// as the current value so users from elsewhere see something sensible.

export const COMMON_TIMEZONES = [
  // Europe — launch markets first
  { zone: "Europe/Luxembourg", label: "Luxembourg" },
  { zone: "Europe/Brussels",   label: "Brussels" },
  { zone: "Europe/Paris",      label: "Paris" },
  { zone: "Europe/Berlin",     label: "Berlin" },
  { zone: "Europe/Amsterdam",  label: "Amsterdam" },
  { zone: "Europe/Zurich",     label: "Zurich" },
  { zone: "Europe/Madrid",     label: "Madrid" },
  { zone: "Europe/Lisbon",     label: "Lisbon" },
  { zone: "Europe/Rome",       label: "Rome" },
  { zone: "Europe/London",     label: "London" },
  // Americas
  { zone: "America/New_York",   label: "New York" },
  { zone: "America/Toronto",    label: "Toronto" },
  { zone: "America/Chicago",    label: "Chicago" },
  { zone: "America/Los_Angeles",label: "Los Angeles" },
  { zone: "America/Sao_Paulo",  label: "São Paulo" },
  // Asia + Oceania
  { zone: "Asia/Dubai",        label: "Dubai" },
  { zone: "Asia/Singapore",    label: "Singapore" },
  { zone: "Asia/Hong_Kong",    label: "Hong Kong" },
  { zone: "Asia/Tokyo",        label: "Tokyo" },
  { zone: "Australia/Sydney",  label: "Sydney" },
];

export function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return null;
  }
}
