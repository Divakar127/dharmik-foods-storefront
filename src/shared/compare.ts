export const compareLimit = 3;
export const comparePath = (ids: number[]) => `/compare?items=${ids.join(",")}`;

/** Product numbers from a shared link such as ?items=24,26,28: whole numbers only, no repeats, at most three. */
export const readCompareIds = (value: string | string[] | undefined) =>
  [...new Set(String(Array.isArray(value) ? value[0] : value || "").split(",").map(part => part.trim()).filter(part => /^\d{1,9}$/.test(part)).map(Number))].slice(0, compareLimit);
