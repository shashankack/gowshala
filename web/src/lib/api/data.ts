import { apiGet } from "@/lib/api/client";

type Params = Record<string, string | undefined | null>;

/** GET a Worker route that wraps its payload as `{ data }` and return the payload. */
export async function apiData<T>(path: string, params?: Params): Promise<T> {
  const res = await apiGet<{ data: T }>(path, params);
  return res.data;
}

/** Like `apiData` but resolves to `fallback` when the call fails. */
export async function apiDataOr<T>(path: string, params: Params | undefined, fallback: T): Promise<T> {
  try {
    return await apiData<T>(path, params);
  } catch {
    return fallback;
  }
}

/** Query-string value from a Next.js `searchParams` entry. */
export function qs(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
