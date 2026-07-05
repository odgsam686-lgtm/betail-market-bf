export const MIN_PRODUCT_INSTALLMENTS = 1;
export const MAX_PRODUCT_INSTALLMENTS = 6;
export const DEFAULT_PRODUCT_MAX_INSTALLMENTS = 6;

const MAX_INSTALLMENTS_MARKER_PATTERN = /^\[zeta:max_installments=(\d+)\]$/i;

export function sanitizeProductMaxInstallments(value?: number | null) {
  if (!value || !Number.isFinite(value)) {
    return DEFAULT_PRODUCT_MAX_INSTALLMENTS;
  }

  return Math.min(
    MAX_PRODUCT_INSTALLMENTS,
    Math.max(MIN_PRODUCT_INSTALLMENTS, Math.round(value))
  );
}

export function extractProductMetadata(description?: string | null) {
  const lines = (description ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let maxInstallments = DEFAULT_PRODUCT_MAX_INSTALLMENTS;
  const visibleLines: string[] = [];

  for (const line of lines) {
    const match = line.match(MAX_INSTALLMENTS_MARKER_PATTERN);

    if (match) {
      maxInstallments = sanitizeProductMaxInstallments(Number(match[1]));
      continue;
    }

    visibleLines.push(line);
  }

  return {
    maxInstallments,
    visibleDescription: visibleLines.join("\n").trim()
  };
}

export function appendProductMetadata(input: {
  description: string;
  maxInstallments?: number | null;
}) {
  const visibleDescription = input.description.trim();
  const maxInstallments = sanitizeProductMaxInstallments(input.maxInstallments);
  const marker = `[zeta:max_installments=${maxInstallments}]`;

  return [visibleDescription, marker].filter(Boolean).join("\n");
}
