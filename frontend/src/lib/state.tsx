"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Plan, Story } from "./data";
import { clearLogin } from "./session";
export type User = {
  name: string;
  contact: string;
  bio: string;
  username?: string;
  email?: string;
  mobile?: string;
  id?: string;
  avatar?: string;
  joinedAt?: string;
};
export type Trip = {
  id: string;
  plan: Plan;
  done: string[];
  started: string;
  finished?: string;
  memories?: Record<string, { text: string; photo?: string }>;
  expenses?: {
    id: string;
    title: string;
    amount: number;
    category: string;
    activityId?: string;
    day?: number;
    createdAt?: string;
    categoryId?: string;
    executionItemId?: string;
  }[];
  packing?: string[];
  packingItems?: string[];
  removedPacking?: string[];
  skipped?: string[];
  currentDay?: number;
  ratings?: Record<string, number>;
  executionDayIds?: Record<number, string>;
};
export type Comment = {
  id: string;
  name: string;
  body: string;
  rating?: number;
  createdAt?: string;
};
type Data = {
  following: string[];
  saved: string[];
  liked: string[];
  drafts: Story[];
  published: Story[];
  custom: Plan[];
  active: Trip | null;
  history: Trip[];
  user: User | null;
  comments: Record<string, Comment[]>;
};
const initial: Data = {
  following: [],
  saved: [],
  liked: [],
  drafts: [],
  published: [],
  custom: [],
  active: null,
  history: [],
  user: null,
  comments: {},
};
type Store = {
  data: Data;
  ready: boolean;
  update: (fn: (data: Data) => Data) => void;
  notice: (message: string) => void;
  logout: () => void;
};
const Context = createContext<Store | null>(null);
export const uid = () => crypto.randomUUID();
export function put<T extends { id: string }>(items: T[], item: T) {
  return [item, ...items.filter((x) => x.id !== item.id)];
}
export function toggle(items: string[], id: string) {
  return items.includes(id) ? items.filter((x) => x !== id) : [...items, id];
}
async function apiGet(url: string) {
  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
  });

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error(`Request failed: ${url}`);
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || "دریافت اطلاعات ناموفق بود.");
  }

  return result;
}

async function loadExecution(executionId: string): Promise<Trip> {
  const detailResult = await apiGet(`/backend-api/executions/${executionId}/`);

  const execution = detailResult.execution;

  const planResult = await apiGet(
    `/backend-api/plans/${execution.planCardId}/`,
  );

  const planData = planResult?.plan;

  const originalActivities = planData?.activities || [];

  const activities = execution.days.flatMap((day: any) =>
    day.items.map((item: any) => {
      const original = originalActivities.find(
        (a: any) => a.id === item.activityId,
      );

      return {
        ...original,
        id: item.activityId || item.id,
        executionItemId: item.id,
        title: item.title,
        day: day.dayNumber,
        time: item.startTime || original?.time || "09:00",
        endTime: item.endTime || original?.endTime,
        duration:
          original?.duration ||
          (item.durationMinutes ? `${item.durationMinutes} دقیقه` : ""),
        kind: item.kind || original?.kind,
        place: item.placeId || original?.place,
      };
    }),
  );

  const [expenseResult] = await Promise.all([
    apiGet(`/backend-api/executions/${executionId}/expenses/`),
  ]);

  const done: string[] = [];
  const skipped: string[] = [];
  const memories: Trip["memories"] = {};
  const ratings: Record<string, number> = {};

  for (const day of execution.days) {
    for (const item of day.items) {
      const activityId = item.activityId || item.id;

      if (item.status === "completed") done.push(activityId);
      if (item.status === "skipped") skipped.push(activityId);

      if (item.rating) ratings[activityId] = item.rating;

      if (item.memory) {
        memories![activityId] = {
          text: item.memory.text || "",
          photo: item.memory.mediaUrl || undefined,
        };
      }
    }
  }

  const plan: Plan = {
    id: String(execution.planCardId),
    serverId: Number(execution.planCardId),
    title: planData?.title || execution.title,
    city: planData?.city || "",
    days: execution.totalDays,
    budget: planData?.budget || "",
    type: planData?.type || "",
    image: planData?.image || "",
    description: planData?.description || "",
    activities,
    start: execution.startDate,
    end: execution.endDate,
    outside: planData?.outside,
    themes: planData?.themes || [],
    dayThemes: planData?.dayThemes || [],
    wanted: planData?.wanted || [],
    backendGenerated: true,
  };

  return {
    id: String(execution.id),
    plan,
    done,
    skipped,
    started: execution.createdAt || execution.startDate,
    finished:
      execution.status === "in_progress" ? undefined : execution.updatedAt,
    currentDay: execution.currentDay,
    executionDayIds: Object.fromEntries(
      execution.days.map((day: any) => [day.dayNumber, String(day.id)]),
    ),
    memories,
    ratings,
    expenses: (expenseResult?.expenses || []).map((expense: any) => ({
      id: String(expense.id),
      title: expense.title,
      amount: Number(expense.amount),
      category: expense.category,
      categoryId: String(expense.categoryId),
      activityId: undefined,
      executionItemId: expense.executionItemId
        ? String(expense.executionItemId)
        : undefined,
      day: expense.dayNumber,
      createdAt: expense.createdAt,
    })),
  };
}
export function Provider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initial);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadUserAndTrips() {
      try {
        const response = await fetch("/backend-api/accounts/profile/", {
          method: "GET",
          credentials: "include",
        });

        if (response.status === 401) {
          if (!cancelled) setData(initial);
          return;
        }

        if (!response.ok) {
          throw new Error("دریافت اطلاعات کاربر ناموفق بود.");
        }

        const result = await response.json();

        if (!result.success || !result.user) {
          if (!cancelled) setData(initial);
          return;
        }

        const backendUser = result.user;

        const user: User = {
          id: String(backendUser.user_id),
          name: `${backendUser.first_name || ""} ${backendUser.last_name || ""}`.trim(),
          contact: backendUser.email || backendUser.mobile || "",
          email: backendUser.email || "",
          mobile: backendUser.mobile || "",
          username: backendUser.username || "",
          bio: backendUser.biography || "",
          avatar: backendUser.profile_image_url || "",
          joinedAt: backendUser.joined_at || "",
        };

        const [activeResult, executionsResult] = await Promise.all([
          apiGet("/backend-api/executions/active/"),
          apiGet("/backend-api/executions/my/?page_size=50"),
        ]);

        const activeExecution = activeResult?.execution;

        const active = activeExecution
          ? await loadExecution(String(activeExecution.id))
          : null;

        const historySummaries = (executionsResult?.executions || []).filter(
          (item: any) => item.status !== "in_progress",
        );

        const historyResults = await Promise.all(
          historySummaries.map(async (item: any) => {
            try {
              return await loadExecution(String(item.id));
            } catch (error) {
              console.error("Loading trip history failed:", item.id, error);
              return null;
            }
          }),
        );

        const history = historyResults.filter(
          (item): item is Trip => item !== null,
        );

        if (!cancelled) {
          setData({
            ...initial,
            user,
            active,
            history,
          });
        }
      } catch (error) {
        console.error("Loading user and trips failed:", error);
        if (!cancelled) setData(initial);
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    loadUserAndTrips();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(id);
  }, [message]);
  function logout() {
    try {
      clearLogin(localStorage, sessionStorage);
    } catch {
      /* Storage may be unavailable. */
    }
    setData((d) => ({ ...d, user: null }));
    setMessage("از حساب کاربری خارج شدی.");
  }
  return (
    <Context.Provider
      value={{ data, ready, update: setData, notice: setMessage, logout }}
    >
      {children}
      <div className={message ? "toast visible" : "toast"} role="status">
        {message}
      </div>
    </Context.Provider>
  );
}
export function useStore() {
  const store = useContext(Context);
  if (!store) throw Error("Missing store");
  return store;
}
