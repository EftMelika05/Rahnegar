import { places, type Plan, type Activity } from "./data";
export const themes = [
  "ترکیبی",
  "تاریخی",
  "طبیعت",
  "خرید",
  "تفریح",
  "موزه",
  "مذهبی",
  "روستا",
];
import { destinations, provinceOf, capitalOf } from "./destinations";
export const cities = destinations.map((d) => d.name);
export { provinceOf, capitalOf };
export const money = (n: number) => n.toLocaleString("fa-IR") + " تومان";
export const km = (
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
) => {
  const r = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) *
      Math.cos(b.lat * r) *
      Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
};
export function candidates(city: string, outside: boolean) {
  const province = provinceOf(city);
  return places.filter(
    (p) => p.region === province && (outside || p.city === capitalOf(province)),
  );
}
export function generatePlan(input: {
  city: string;
  start: string;
  end: string;
  days: number;
  budget: string;
  type: string;
  outside: boolean;
  themes: string[];
  dayThemes?: string[][];
  wanted: string[];
}): Plan {
  const pool = candidates(input.city, input.outside),
    unused = pool.filter((p) => !isFood(p.kind));
  const activities: Activity[] = [];

  const add = (
    day: number,
    title: string,
    time: string,
    kind: string,
    place?: string,
    distance?: number,
  ) =>
    activities.push({
      id: crypto.randomUUID(),
      day,
      title,
      time,
      endTime: (
        {
          "08:00": "09:00",
          "09:30": "11:30",
          "12:30": "13:30",
          "14:00": "16:00",
          "19:00": "20:00",
        } as Record<string, string>
      )[time],
      kind,
      duration: kind === "گردش" ? "۲ ساعت" : "۱ ساعت",
      place,
      distance,
    });
  for (let day = 1; day <= input.days; day++) {
    const selectedThemes = input.dayThemes?.[day - 1]?.length
      ? input.dayThemes[day - 1]
      : [input.themes[day - 1] || "ترکیبی"];
    const pick = (near?: (typeof pool)[number]) => {
      const eligible = near
        ? unused.filter((p) => p.city === near.city)
        : unused;
      eligible.sort((a, b) => {
        const score = (p: (typeof pool)[number]) =>
          (input.wanted.includes(p.id) ? -1000 : 0) +
          (selectedThemes.includes(p.kind) ? -100 : 0) +
          (p.financialLevel === input.budget ? -20 : 0) +
          (near ? km(near, p) : 0);
        return score(a) - score(b);
      });
      const picked = eligible[0];
      if (picked) unused.splice(unused.indexOf(picked), 1);
      return picked;
    };
    const a = pick(),
      b = a ? pick(a) : undefined;
    const dayCity = a?.city || capitalOf(input.city);
    const meal = (
      kind: string,
      near?: (typeof pool)[number],
      exclude?: string,
    ) =>
      mealChoices(pool, dayCity, kind).sort(
        (x, y) =>
          Number(x.id === exclude) -
          Number(y.id === exclude) +
          (near ? (km(x, near) - km(y, near)) * 0.001 : 0),
      )[0];
    const breakfast = meal("صبحانه", a),
      lunch = meal("ناهار", a),
      dinner = meal("شام", b || a, lunch?.id);
    add(day, breakfast?.title || "صبحانه", "08:00", "صبحانه", breakfast?.id);
    if (a) add(day, a.title, "09:30", "گردش", a.id);
    add(day, lunch?.title || "ناهار", "12:30", "ناهار", lunch?.id);
    if (b)
      add(
        day,
        b.title,
        "14:00",
        "گردش",
        b.id,
        a && !a.approximateLocation && !b.approximateLocation
          ? Math.round(km(a, b) * 10) / 10
          : undefined,
      );
    add(day, dinner?.title || "شام", "19:00", "شام", dinner?.id);
  }
  return {
    ...input,
    city: provinceOf(input.city),
    id: crypto.randomUUID(),
    title: "سفر به " + provinceOf(input.city),
    image: pool[0]?.image || "hero",
    description:
      "برنامه پیشنهادی روزانه · زمان رفت‌وآمد و ساعات بازدید نیازمند بررسی است.",
    activities,
  };
}

export function publicPlans(stories: import("./data").Story[]) {
  return stories
    .filter((s) => s.plan)
    .map((s) => ({ ...s.plan!, id: "shared-" + s.id, author: s.author }));
}

export const isFood = (kind: string) => kind === "کافه" || kind === "رستوران";
export const mealMatches = (p: { id: string; kind: string }, _kind: string) =>
  p.kind === "کافه" || p.kind === "رستوران";
export const isMeal = (kind?: string) =>
  ["صبحانه", "ناهار", "شام"].includes(kind || "");
export const themeIcon = (theme: string) =>
  (
    ({
      ترکیبی: "✦",
      تاریخی: "🏛",
      طبیعت: "🌿",
      خرید: "🛍",
      تفریح: "🎡",
      موزه: "🖼",
      مذهبی: "◈",
      روستا: "⌂",
    }) as Record<string, string>
  )[theme] || "✦";
// Prefer food in the day's city; if the catalog lacks that meal type,
// use the nearest eligible catalog city inside the allowed destination.
function mealChoices(pool: typeof places, city: string, kind: string) {
  const eligible = pool.filter((p) => mealMatches(p, kind));
  const local = eligible.filter((p) => p.city === city);
  if (local.length) return local;
  const anchor = pool.find((p) => p.city === city);
  if (!anchor) return eligible;
  const nearest = [...eligible].sort(
    (a, b) => km(anchor, a) - km(anchor, b),
  )[0];
  return nearest ? eligible.filter((p) => p.city === nearest.city) : [];
}
export function replacementPlaces(plan: Plan, a: Activity) {
  const pool = candidates(plan.city, !!plan.outside);
  const visit = plan.activities.find(
    (x) => x.day === a.day && !isMeal(x.kind) && x.place,
  );
  const own = pool.find((p) => p.id === a.place);
  const local =
    pool.find((p) => p.id === visit?.place) ||
    own ||
    pool.find(
      (p) =>
        p.id === plan.activities.find((x) => x.day === a.day && x.place)?.place,
    );
  const city = local?.city || capitalOf(plan.city);
  return isMeal(a.kind)
    ? mealChoices(pool, city, a.kind!)
    : pool.filter((p) => p.city === city && !isFood(p.kind));
}
export function validSchedule(plan: Plan, minDay = 1) {
  for (let day = minDay; day <= plan.days; day++) {
    const list = plan.activities
      .filter((a) => a.day === day)
      .sort((a, b) => a.time.localeCompare(b.time));
    if (!list.length) return false;
    const meals = list.filter((a) => isMeal(a.kind));
    if (
      meals.length !== 3 ||
      ["صبحانه", "ناهار", "شام"].some(
        (kind) => meals.filter((a) => a.kind === kind).length !== 1,
      )
    )
      return false;
    const breakfast = meals.find((a) => a.kind === "صبحانه"),
      lunch = meals.find((a) => a.kind === "ناهار"),
      dinner = meals.find((a) => a.kind === "شام");
    if (
      !breakfast ||
      !lunch ||
      !dinner ||
      !(breakfast.time < lunch.time && lunch.time < dinner.time) ||
      list[0].id !== breakfast.id ||
      list[list.length - 1].id !== dinner.id
    )
      return false;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (
        (!a.place && !isMeal(a.kind)) ||
        !a.time ||
        !a.endTime ||
        a.time < "08:00" ||
        a.endTime > "22:00" ||
        a.time >= a.endTime ||
        (i > 0 && list[i - 1].endTime! > a.time)
      )
        return false;
    }
  }
  return true;
}
export function normalizeMeals(
  plan: Plan,
  makeId: () => string,
  minDay = 1,
): Plan {
  const activities = plan.activities.filter((a) => a.day < minDay);
  for (let d = minDay; d <= plan.days; d++) {
    const old = plan.activities.filter((a) => a.day === d);
    if (validSchedule({ ...plan, days: d }, d)) {
      activities.push(...old);
      continue;
    }
    const visits = old.filter(
      (a) =>
        !isMeal(a.kind) &&
        !isFood(places.find((p) => p.id === a.place)?.kind || "") &&
        a.place &&
        candidates(plan.city, !!plan.outside).some((p) => p.id === a.place),
    );
    const city =
      places.find(
        (p) => p.id === (visits[0]?.place || old.find((a) => a.place)?.place),
      )?.city || capitalOf(plan.city);
    const pool = candidates(plan.city, !!plan.outside);
    const meal = (
      kind: string,
      time: string,
      endTime: string,
      exclude?: string,
    ): Activity => {
      const prior = old.find((a) => a.kind === kind);
      const choices = mealChoices(pool, city, kind);
      const p =
        choices.find((p) => p.id === prior?.place) ||
        choices.find((p) => p.id !== exclude) ||
        choices[0];
      return {
        id: prior?.id || makeId(),
        day: d,
        kind,
        title: p?.title || kind + " · نیاز به انتخاب مکان غذایی",
        place: p?.id,
        time,
        endTime,
        duration: "۱ ساعت",
      };
    };
    const first = meal("صبحانه", "08:00", "09:00"),
      lunch = meal("ناهار", "12:30", "13:30"),
      dinner = meal("شام", "19:00", "20:00", lunch.place);
    activities.push(
      first,
      ...visits
        .slice(0, 1)
        .map((a) => ({ ...a, kind: "گردش", time: "09:30", endTime: "11:30" })),
      lunch,
      ...visits
        .slice(1)
        .map((a, i) => ({
          ...a,
          kind: "گردش",
          time: `${14 + i}:00`,
          endTime: `${15 + i}:00`,
        })),
      dinner,
    );
  }
  return { ...plan, activities };
}

export function removeVisit(plan: Plan, id: string, minDay = 1): Plan {
  const activity = plan.activities.find((a) => a.id === id);
  if (!activity || isMeal(activity.kind) || activity.day < minDay) return plan;
  const activities = plan.activities.filter((a) => a.id !== id);
  const wanted = plan.wanted?.filter(
    (placeId) =>
      placeId !== activity.place ||
      activities.some((item) => item.place === placeId),
  );
  const missingWanted = plan.missingWanted?.filter(
    (item) => item.id !== activity.place,
  );
  return {
    ...plan,
    activities,
    wanted,
    missingWanted,
    warnings: missingWanted?.length
      ? plan.warnings
      : plan.warnings?.filter(
          (message) =>
            !message.includes("برخی مکان‌های ضروری به دلیل محدودیت زمانی"),
        ),
  };
}
