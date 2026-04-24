const dateKeys = new Set(["createdAt"]);

function reviveDates(_key: string, value: unknown): unknown {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return new Date(value);
  }

  return value;
}

function prepareForStorage<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (key, value) => {
      if (dateKeys.has(key) && value instanceof Date) {
        return value.toISOString();
      }

      return value;
    }),
  ) as T;
}

export function saveToStorage<T>(key: string, data: T): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(prepareForStorage(data)));
}

export function getFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }

  const stored = window.localStorage.getItem(key);

  if (!stored) {
    return fallback;
  }

  try {
    return JSON.parse(stored, reviveDates) as T;
  } catch {
    return fallback;
  }
}

export const STORAGE_KEYS = {
  thoughts: "mindforge:thoughts",
  discomfortEntries: "mindforge:discomfort-entries",
} as const;
