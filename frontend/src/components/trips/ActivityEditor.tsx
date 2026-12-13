"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  MapPin,
  Pencil,
  Trash2,
  X,
  Utensils,
  Route,
} from "lucide-react";
import { fa, places, type Activity, type Plan } from "@/lib/data";
import { Picture } from "@/components/ui";
import { move } from "./helpers";
import { addDays, formatDate, digits } from "@/lib/jalali";
import { replacementPlaces, isMeal, removeVisit } from "@/lib/planner";
import s from "./TripStudio.module.css";

function PlaceSummary({ id }: { id?: string }) {
  const place = places.find((item) => item.id === id);
  if (!place) return null;
  return (
    <div className={s.placeSummary}>
      <p>{place.description}</p>
      {place.facilities.length > 0 && (
        <div className={s.facilityTags}>
          {place.facilities.map((facility) => (
            <span
              key={facility.name}
              title={facility.description || facility.name}
            >
              {facility.name}
              {facility.description ? ` · ${facility.description}` : ""}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

type Props = {
  plan: Plan;
  onChange: (plan: Plan) => void;
  onFinish?: (day: number) => void | Promise<void>;
  availablePlaceSlugs?: string[];
  minDay?: number;
};

export function ActivityEditor({
  plan,
  onChange,
  onFinish,
  availablePlaceSlugs,
  minDay = 1,
}: Props) {
  const [editing, setEditing] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const rail = useRef<HTMLDivElement>(null);

  function change(id: string, patch: Partial<Activity>) {
    onChange({
      ...plan,
      activities: plan.activities.map((activity) =>
        activity.id === id ? { ...activity, ...patch } : activity,
      ),
    });
  }

  function shift(direction: number) {
    rail.current?.scrollBy({ left: direction * 350, behavior: "smooth" });
  }

  async function finishEditing(day: number) {
    setFinishing(true);
    try {
      await onFinish?.(day);
      setEditing(null);
    } catch {
      // The parent displays the server error; keep the editor open for correction.
    } finally {
      setFinishing(false);
    }
  }

  return (
    <div className={s.editor}>
      {minDay === 1 && (
        <label className={s.planName}>
          نام برنامه
          <input
            value={plan.title}
            onChange={(event) =>
              onChange({ ...plan, title: event.target.value })
            }
          />
        </label>
      )}

      <div className={s.sectionTitle}>
        <div>
          <h3>کارت‌های روزانه</h3>
          <p>برای دیدن روزهای بعد، کارت‌ها را به چپ بکش.</p>
        </div>
        <div className={s.arrows}>
          <button type="button" aria-label="روز قبل" onClick={() => shift(1)}>
            <ArrowRight size={20} />
          </button>
          <button type="button" aria-label="روز بعد" onClick={() => shift(-1)}>
            <ArrowLeft size={20} />
          </button>
        </div>
      </div>

      <div
        ref={rail}
        className={s.dayRail}
        tabIndex={0}
        aria-label="پلن کارت‌های روزانه"
      >
        {Array.from({ length: plan.days }, (_, index) => {
          const day = index + 1;
          if (day < minDay) return null;
          const list = plan.activities
            .filter((activity) => activity.day === day)
            .sort((a, b) => a.time.localeCompare(b.time));
          const cover =
            places.find(
              (place) =>
                place.id === list.find((activity) => activity.place)?.place,
            )?.image || plan.image;

          return (
            <article className={s.dayCard} key={day}>
              <div className={s.dayCover}>
                <Picture image={cover} />
                <div>
                  <small>برنامه روزانه</small>
                  <h3>روز {fa(day)}</h3>
                  <span>
                    {plan.dayThemes?.[day - 1]?.join(" · ") ||
                      plan.themes?.[day - 1] ||
                      "ترکیبی"}
                    {plan.start
                      ? ` · ${formatDate(addDays(plan.start, day - 1))}`
                      : ""}
                  </span>
                </div>
                <button
                  type="button"
                  className={s.editIcon}
                  aria-label={`ویرایش روز ${fa(day)}`}
                  onClick={() => setEditing(editing === day ? null : day)}
                >
                  {editing === day ? <X size={17} /> : <Pencil size={17} />}
                </button>
              </div>
              <div className={s.dayBody}>
                <div className={s.dayMeta}>
                  <span>
                    <CalendarDays size={16} /> {fa(list.length)} فعالیت
                  </span>
                  <span>
                    <MapPin size={16} /> {plan.city}
                  </span>
                </div>
                {list.length ? (
                  list.map((activity) => (
                    <div className={s.dayActivity} key={activity.id}>
                      <div className={s.timelineDot} />
                      <div>
                        <small dir="ltr">
                          {digits(activity.time)}
                          {activity.endTime
                            ? ` – ${digits(activity.endTime)}`
                            : ""}
                        </small>
                        <strong>{activity.title || "فعالیت جدید"}</strong>
                        {activity.kind && <span>{activity.kind}</span>}
                        {activity.travelMinutes ? (
                          <small>
                            <Route size={12} /> حدود{" "}
                            {fa(activity.travelMinutes)} دقیقه مسیر
                          </small>
                        ) : null}
                        <PlaceSummary id={activity.place} />
                      </div>
                      <button
                        type="button"
                        className={s.smallIcon}
                        aria-label={`ویرایش ${activity.title}`}
                        onClick={() => setEditing(day)}
                      >
                        <Pencil size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <p>هنوز فعالیتی ندارد.</p>
                )}
                <button
                  type="button"
                  className={s.dayButton}
                  onClick={() => setEditing(editing === day ? null : day)}
                >
                  <Pencil size={16} /> ویرایش روز
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {editing !== null && editing >= minDay && editing <= plan.days && (
        <section className={s.editPanel}>
          <div className={s.sectionTitle}>
            <div>
              <h3>ویرایش روز {fa(editing)}</h3>
              <p>
                مکان و ساعت فعالیت‌ها را تغییر بده. تم روز پس از تولید برنامه
                ثابت است.
              </p>
            </div>
            <button
              type="button"
              className={s.smallIcon}
              aria-label="بستن"
              onClick={() => setEditing(null)}
            >
              <X size={20} />
            </button>
          </div>

          {plan.activities
            .filter((activity) => activity.day === editing)
            .map((activity, index, list) => {
              const meal = isMeal(activity.kind);
              const place = places.find((item) => item.id === activity.place);
              const replacements = replacementPlaces(plan, activity).filter(
                (item) =>
                  !availablePlaceSlugs || availablePlaceSlugs.includes(item.id),
              );
              const options =
                meal && activity.mealOptions?.length
                  ? activity.mealOptions
                  : [];
              const currentIsAvailable = options.some(
                (option) => option.place === activity.place,
              );

              return (
                <article className={s.editorTile} key={activity.id}>
                  <header>
                    <span>
                      {meal ? <Utensils size={16} /> : <MapPin size={16} />}{" "}
                      {activity.kind || "گردش"}
                    </span>
                    <strong>{activity.title}</strong>
                    {meal && <small>مدت وعده: یک ساعت</small>}
                  </header>
                  <div className={s.editorTileBody}>
                    {place ? (
                      <Picture image={place.image} />
                    ) : (
                      <span className={s.emptyVenue}>
                        <MapPin size={25} />
                      </span>
                    )}
                    <div>
                      <label>
                        {meal
                          ? "پیشنهادهای کافه و رستوران"
                          : "تغییر مکان پیشنهادی"}
                        <select
                          value={activity.place || ""}
                          onChange={(event) => {
                            const selectedOption = options.find(
                              (option) => option.place === event.target.value,
                            );
                            if (selectedOption) {
                              change(activity.id, {
                                place: selectedOption.place,
                                title: selectedOption.title,
                                distance: selectedOption.distance ?? undefined,
                                travelMinutes: selectedOption.travelMinutes,
                                routeSource: selectedOption.routeSource,
                              });
                              return;
                            }
                            const next = replacements.find(
                              (item) => item.id === event.target.value,
                            );
                            if (next)
                              change(activity.id, {
                                place: next.id,
                                title: next.title,
                                distance: undefined,
                              });
                          }}
                        >
                          <option value="">
                            {meal ? "بدون انتخاب مکان" : "انتخاب مکان"}
                          </option>
                          {options.map((option, optionIndex) => (
                            <option
                              key={`${option.place}-${optionIndex}`}
                              value={option.place || ""}
                            >
                              {option.label} · {option.title}
                              {option.travelMinutes != null
                                ? ` · ${fa(option.travelMinutes)} دقیقه مسیر`
                                : ""}
                            </option>
                          ))}
                          {activity.place &&
                            !currentIsAvailable &&
                            !replacements.some(
                              (item) => item.id === activity.place,
                            ) && (
                              <option value={activity.place}>
                                {activity.title}
                              </option>
                            )}
                          {(!meal || !options.length) &&
                            replacements.map((replacement) => (
                              <option
                                key={replacement.id}
                                value={replacement.id}
                              >
                                {replacement.title}
                              </option>
                            ))}
                        </select>
                      </label>
                      {options.length > 0 && (
                        <div className={s.hint}>
                          {options.map((option, optionIndex) => (
                            <p key={`${option.place}-${optionIndex}`}>
                              <strong>{option.label}:</strong> {option.title}
                              {option.travelMinutes != null
                                ? ` · ${fa(option.travelMinutes)} دقیقه مسیر`
                                : ""}
                              {option.distance != null
                                ? ` · ${Number(option.distance).toFixed(1)} کیلومتر`
                                : ""}
                            </p>
                          ))}
                        </div>
                      )}
                      {!meal && !replacements.length && (
                        <small>برای این شهر مکان جایگزین ثبت نشده است.</small>
                      )}
                      <PlaceSummary id={activity.place} />
                    </div>
                    <div className={s.editorTimes}>
                      <label>
                        شروع
                        <input
                          type="time"
                          value={activity.time}
                          onChange={(event) =>
                            change(activity.id, { time: event.target.value })
                          }
                        />
                      </label>
                      <label>
                        پایان
                        <input
                          type="time"
                          value={activity.endTime || ""}
                          onChange={(event) =>
                            change(activity.id, { endTime: event.target.value })
                          }
                        />
                      </label>
                    </div>
                  </div>
                  {!meal && (
                    <div className={s.arrows}>
                      <button
                        type="button"
                        disabled={
                          !list[index - 1] || isMeal(list[index - 1].kind)
                        }
                        aria-label="بالا"
                        onClick={() =>
                          onChange({
                            ...plan,
                            activities: move(plan.activities, activity, -1),
                          })
                        }
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={
                          !list[index + 1] || isMeal(list[index + 1].kind)
                        }
                        aria-label="پایین"
                        onClick={() =>
                          onChange({
                            ...plan,
                            activities: move(plan.activities, activity, 1),
                          })
                        }
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button
                        type="button"
                        className={s.removeVisit}
                        aria-label={`حذف ${activity.title}`}
                        onClick={() => {
                          if (window.confirm("این بازدید از برنامه حذف شود؟"))
                            onChange(removeVisit(plan, activity.id, minDay));
                        }}
                      >
                        <Trash2 size={16} /> حذف بازدید
                      </button>
                    </div>
                  )}
                </article>
              );
            })}

          <div className={s.bottom}>
            <button
              type="button"
              className={s.primary}
              disabled={finishing}
              onClick={() => finishEditing(editing)}
            >
              <Check size={18} />{" "}
              {finishing ? "در حال بررسی زمان‌بندی..." : "پایان ویرایش"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
