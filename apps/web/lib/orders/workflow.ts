export const SELLER_READY_MARKER = "[seller_ready]";

export function isOrderMarkedReadyFromNotes(notes?: string | null) {
  return notes?.includes(SELLER_READY_MARKER) ?? false;
}

export function stripInternalOrderMarkers(notes?: string | null) {
  if (!notes) {
    return "";
  }

  return notes
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line !== SELLER_READY_MARKER)
    .join("\n")
    .trim();
}

export function appendSellerReadyMarker(notes?: string | null) {
  if (isOrderMarkedReadyFromNotes(notes)) {
    return notes ?? null;
  }

  const visibleNotes = stripInternalOrderMarkers(notes);
  return [visibleNotes, SELLER_READY_MARKER].filter(Boolean).join("\n");
}
