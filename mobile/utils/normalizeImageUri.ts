export function normalizeImageUri(
  value: unknown
): string | null {
  // Handle arrays by finding the first valid URL.
  if (Array.isArray(value)) {
    for (const item of value) {
      const result = normalizeImageUri(item);

      if (result) {
        return result;
      }
    }

    return null;
  }

  // Handle objects containing image URL properties.
  if (
    typeof value === "object" &&
    value !== null
  ) {
    const item = value as Record<string, unknown>;

    return (
      normalizeImageUri(item.uri) ||
      normalizeImageUri(item.url) ||
      normalizeImageUri(item.file_url)
    );
  }

  // Reject anything that isn't a string.
  if (typeof value !== "string") {
    return null;
  }

  const uri = value.trim();

  // Reject empty and invalid placeholder values.
  if (
    !uri ||
    uri === "null" ||
    uri === "undefined"
  ) {
    return null;
  }

  return uri;
}