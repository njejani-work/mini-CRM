// { q: 'acme', page: 2, companyId: undefined } → '?q=acme&page=2' (empty values are left out)
export function toQuery(
  params: Record<string, string | number | boolean | undefined | null>,
) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '')
      search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

// '' → undefined, so optional fields left blank are not sent to the API
export const blankToUndefined = (value: string | undefined) =>
  value?.trim() ? value.trim() : undefined;

// '' → null, for links the user wants to clear (company, contact, owner)
export const blankToNull = (value: string | undefined) =>
  value?.trim() ? value.trim() : null;
