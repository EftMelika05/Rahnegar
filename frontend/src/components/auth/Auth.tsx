"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/lib/state";
import { authenticate } from "@/lib/auth-api";
import { apiErrorMessage } from "@/lib/use-api-resource";
import { AuthShell } from "./AuthShell";
import styles from "./Auth.module.css";
import { Icon } from "@/components/ui";

type Mode = "login" | "register" | "forgot";

// ایمیل یا شماره موبایل با فرمت 09xxxxxxxxx
const contactPattern = /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|09\d{9})$/;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function modeFromParam(value: string | null): Mode {
  if (value === "register") return "register";
  if (value === "forgot") return "forgot";
  return "login";
}

function toLatinDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (c) => {
    const persian = "۰۱۲۳۴۵۶۷۸۹";
    const arabic = "٠١٢٣٤٥٦٧٨٩";

    const index = persian.indexOf(c);
    return String(index !== -1 ? index : arabic.indexOf(c));
  });
}

async function getResponseData(response: Response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function getCsrfToken() {
  const response = await fetch("/backend-api/accounts/csrf/", {
    method: "GET",
    credentials: "include",
  });

  const result = await getResponseData(response);

  if (!response.ok || !result.csrfToken) {
    throw new Error("دریافت CSRF Token ناموفق بود.");
  }

  return result.csrfToken as string;
}

export function Auth() {
  const router = useRouter();
  const params = useSearchParams();
  const { setServerUser, notice } = useStore();
  const returnTo =
    params.get("returnTo") === "/builder" ? "/builder" : "/profile";
  const authHref = (next: Mode) =>
    `/auth?mode=${next}${returnTo === "/builder" ? "&returnTo=%2Fbuilder" : ""}`;
  const mode = modeFromParam(params.get("mode"));

  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function go(next: Mode) {
    setError("");
    setShow(false);
    router.replace(authHref(next));
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const values = new FormData(e.currentTarget);
    setError("");
    if (mode === "forgot") {
      setError("سرویس بازیابی رمز عبور هنوز به سرور متصل نشده است.");
      return;
    }
    const password = String(values.get("password") || "");
    if (!password) {
      setError("رمز عبور را وارد کن.");
      return;
    }
    let body: unknown;

    if (mode === "register") {
      const first = String(values.get("firstName") || "").trim();
      const last = String(values.get("lastName") || "").trim();
      const username = String(values.get("username") || "").trim();
      const contact = toLatinDigits(String(values.get("contact") || "").trim());
      const confirm = String(values.get("confirmPassword") || "");

      const isEmail = emailPattern.test(contact);
      const isMobile = /^09\d{9}$/.test(contact);

      if (
        !first ||
        !last ||
        username.length < 3 ||
        username.length > 50 ||
        (!isEmail && !isMobile) ||
        password.length < 8 ||
        password !== confirm
      ) {
        setError(
          "نام، نام کاربری، ایمیل یا شماره موبایل معتبر و رمز عبور را بررسی کن.",
        );
        return;
      }

      body = {
        username,
        first_name: first,
        last_name: last,
        email: isEmail ? contact : null,
        mobile: isMobile ? contact : null,
        password,
        confirm_password: confirm,
      };
    }
     else {
      const contact = toLatinDigits(String(values.get("contact") || "").trim());
      if (!contactPattern.test(contact)) {
        setError("ایمیل یا شماره موبایل معتبر وارد کن.");
        return;
      }
      body = { identifier: contact, password };
    }
    setLoading(true);
    try {
      const user = await authenticate(mode, body);

      setServerUser(user);

      notice(
        mode === "register"
          ? "ثبت‌نام با موفقیت انجام شد."
          : "با موفقیت وارد شدی.",
      );

      router.push(returnTo);
    } catch (error) {
      setError(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const title =
    mode === "login"
      ? "خوش برگشتی"
      : mode === "register"
        ? "حساب ره‌نگار بساز"
        : "بازیابی رمز عبور";

  const lead =
    mode === "login"
      ? "برای ادامه وارد حسابت شو."
      : mode === "register"
        ? "اطلاعاتت را وارد کن تا حساب ره‌نگار بسازی."
        : "ایمیل حسابت را وارد کن تا لینک بازیابی برایت ارسال شود.";

  return (
    <AuthShell>
      {mode !== "forgot" && (
        <div className="segmented">
          {(["login", "register"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              onClick={() => go(item)}
            >
              {item === "login" ? "ورود" : "ثبت‌نام"}
            </button>
          ))}
        </div>
      )}

      <h2>{title}</h2>

      <p className={styles.lead}>{lead}</p>

      <form className={`stack ${styles.fields}`} onSubmit={submit} noValidate>
        {mode === "register" && (
          <>
            <div className={styles.pair}>
              <label>
                نام
                <input
                  name="firstName"
                  placeholder="مثلاً سارا"
                  autoComplete="given-name"
                  required
                />
              </label>

              <label>
                نام خانوادگی
                <input
                  name="lastName"
                  placeholder="مثلاً محمدی"
                  autoComplete="family-name"
                  required
                />
              </label>
            </div>

            <label>
              نام کاربری
              <input
                name="username"
                placeholder="rahnegar_user"
                autoComplete="username"
                minLength={3}
                maxLength={50}
                required
                dir="ltr"
              />
            </label>

            <label>
              ایمیل یا شماره موبایل
              <input
                name="contact"
                type="text"
                placeholder="name@example.com یا 09123456789"
                autoComplete="email"
                required
                dir="ltr"
              />
            </label>
          </>
        )}

        {mode === "login" && (
          <label>
            ایمیل یا شماره موبایل
            <input
              name="contact"
              type="text"
              autoComplete="username"
              required
              dir="ltr"
              placeholder="name@example.com یا 09123456789"
            />
          </label>
        )}

        {mode === "forgot" && (
          <label>
            ایمیل
            <input
              name="contact"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              required
              dir="ltr"
            />
          </label>
        )}

        {mode !== "forgot" && (
          <label>
            رمز عبور
            <input
              name="password"
              type={show ? "text" : "password"}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              minLength={8}
              required
              dir="ltr"
              placeholder="حداقل ۸ نویسه"
            />
          </label>
        )}

        {mode === "register" && (
          <label>
            تکرار رمز عبور
            <input
              name="confirmPassword"
              type={show ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              required
              dir="ltr"
              placeholder="رمز عبور را دوباره وارد کن"
            />
          </label>
        )}

        {mode !== "forgot" && (
          <div className="row spread">
            <label className="check">
              <input name="remember" type="checkbox" disabled /> حفظ نشست (پس از
              تکمیل سرویس حساب)
            </label>
            <button
              type="button"
              className="text-button"
              onClick={() => setShow(!show)}
            >
              {show ? "پنهان‌کردن رمز" : "نمایش رمز"}
            </button>
          </div>
        )}
        {mode === "register" && (
          <div className="row spread">
            <label className="check">
              <input name="remember" type="checkbox" disabled /> حفظ نشست (پس از
              تکمیل سرویس حساب)
            </label>

            <button
              type="button"
              className="text-button"
              onClick={() => setShow(!show)}
            >
              {show ? "پنهان‌کردن رمز" : "نمایش رمز"}
            </button>
          </div>
        )}

        {mode === "login" && (
          <p className={styles.switch}>
            <Link className={styles.link} href={authHref("forgot")}>
              رمز عبور را فراموش کرده‌ای؟
            </Link>
          </p>
        )}

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button disabled={loading} className={`button ${styles.submit}`}>
          {loading
            ? "در حال ارتباط با سرور…"
            : mode === "login"
              ? "ورود"
              : mode === "register"
                ? "ثبت‌نام"
                : "ارسال لینک بازیابی"}{" "}
          <Icon name="arrow" />
        </button>
      </form>

      {mode === "register" && (
        <p className={styles.switch}>
          قبلاً حساب داری؟ <Link href={authHref("login")}>ورود</Link>
        </p>
      )}

      {mode === "forgot" && (
        <p className={styles.switch}>
          <Link href={authHref("login")}>بازگشت به ورود</Link>
        </p>
      )}

      {mode === "login" && (
        <p className={styles.switch}>
          حساب نداری؟ <Link href="/auth?mode=register">ثبت‌نام</Link>
        </p>
      )}
    </AuthShell>
  );
}
