import { apiRequest } from "./api-client";
import { csrfRequest } from "./auth-api";
import type { Story } from "./data";
import type { ApiPlace } from "./places-api";
import type { getPlanFromServer } from "./plans-api";

type RawPlan = Omit<Awaited<ReturnType<typeof getPlanFromServer>>, "id" | "activities" | "wanted" | "image"> & { id: number; image: string | null };
export type SavedItems = { keys: string[]; places: ApiPlace[]; plans: RawPlan[]; travelogues: Story[] };

export const getSaved = (signal?: AbortSignal) => apiRequest<SavedItems>("saves", { signal });

/** key: "place:ID" | "plan:ID" | "story:SLUG" */
export function setSaved(key: string, saved: boolean) {
  const at = key.indexOf(":");
  return csrfRequest<{ saved: boolean }>(saved ? "POST" : "DELETE", `saves/${key.slice(0, at)}/${encodeURIComponent(key.slice(at + 1))}`);
}
