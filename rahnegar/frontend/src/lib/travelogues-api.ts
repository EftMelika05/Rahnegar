import { apiRequest } from "./api-client";
import { csrfRequest } from "./auth-api";
import type { Story } from "./data";

export type Pagination = { page: number; page_size: number; total_count: number; total_pages: number };
export type StoryInput = {
  title: string; body: string; cityId: number | null; place: string | null; image: string;
  status: "draft" | "published"; startDate: string | null; endDate: string | null;
  photos: string[]; journal: NonNullable<Story["journal"]>;
};
type One = { travelogue: Story };
const path = (id: string) => `travelogues/${encodeURIComponent(id)}`;

export const listStories = (params: Record<string, string | number | undefined>, signal?: AbortSignal) =>
  apiRequest<{ travelogues: Story[]; pagination: Pagination }>("travelogues", { params, signal });
export const myStories = async (signal?: AbortSignal) =>
  (await apiRequest<{ travelogues: Story[] }>("travelogues/mine", { signal })).travelogues;
export const getStory = async (id: string, signal?: AbortSignal) => (await apiRequest<One>(path(id), { signal })).travelogue;
export const createStory = async (input: StoryInput) => (await csrfRequest<One>("POST", "travelogues", input)).travelogue;
export const createStoryFromTrip = async (executionId: string) =>
  (await csrfRequest<One>("POST", "travelogues", { executionId })).travelogue;
export const updateStory = async (id: string, input: StoryInput) => (await csrfRequest<One>("PUT", path(id), input)).travelogue;
export const deleteStory = (id: string) => csrfRequest<unknown>("DELETE", path(id));
export const likeStory = (id: string, liked: boolean) =>
  csrfRequest<{ likes: number; liked: boolean }>(liked ? "POST" : "DELETE", `${path(id)}/like`);
