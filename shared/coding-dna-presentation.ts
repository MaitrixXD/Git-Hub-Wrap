export function codingDnaValue(data: unknown, id: string): number | null {
  if (!Array.isArray(data)) return null;
  const dimension = data.find((item: unknown) =>
    item !== null && typeof item === "object" && "id" in item && item.id === id
  );
  const value: unknown = dimension?.value;
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1 ? value : null;
}
