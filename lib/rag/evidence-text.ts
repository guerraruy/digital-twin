export function fold(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

// Preserve leading/internal dots and language suffixes. A bare name must
// not match a different identifier that merely shares its prefix.
export function tokens(text: string): string[] {
  return (
    fold(text).match(/\.?[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*(?:\+\+|#)?/gu) ?? []
  );
}
