/** Split a file name so the extension (including the leading dot) can stay visible. */
export function splitImportFileName(fileName: string): { stem: string; extension: string } {
  const trimmed = fileName.trim();
  const dot = trimmed.lastIndexOf(".");
  if (dot <= 0 || dot === trimmed.length - 1) {
    return { stem: trimmed, extension: "" };
  }
  return { stem: trimmed.slice(0, dot), extension: trimmed.slice(dot) };
}
