"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useStore, type User } from "@/lib/state";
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
  const { update, notice } = useStore();

  const mode = modeFromParam(params.get("mode"));

  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [loading, setLoading] = useState(false);

  function go(next: Mode) {
    setError("");
    setShow(false);

    if (next !== "forgot") {
      setResetSent(false);
    }

    router.replace(
      next === "login"
        ? "/auth?mode=login"
        : next === "register"
          ? "/auth?mode=register"
          : "/auth?mode=forgot",
    );
  }

  function saveUser(user: User, remember: boolean) {
    sessionStorage.removeItem("gashta-user");
    sessionStorage.removeItem("gashta-session-only");

    if (!remember) {
      sessionStorage.setItem("gashta-user", JSON.stringify(user));
      sessionStorage.setItem("gashta-session-only", "1");
    }

    update((d) => ({ ...d, user }));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    const values = new FormData(e.currentTarget);

    setError("");

    // بازیابی رمز عبور
    if (mode === "forgot") {
      const email = toLatinDigits(String(values.get("contact") || "").trim());

      if (!emailPattern.test(email)) {
        setError("یک ایمیل معتبر وارد کن.");
        setResetSent(false);
        return;
      }

      setResetSent(true);
      return;
    }

    // اطلاعات مشترک ورود و ثبت‌نام
    const contact = toLatinDigits(String(values.get("contact") || "").trim());

    const password = String(values.get("password") || "");

    if (!contactPattern.test(contact)) {
      setError("ایمیل یا شماره موبایل معتبر وارد کن.");
      return;
    }

    if (!password) {
      setError("رمز عبور را وارد کن.");
      return;
    }

    setLoading(true);

    try {
      // ثبت‌نام
      if (mode === "register") {
        const firstName = String(values.get("firstName") || "").trim();

        const lastName = String(values.get("lastName") || "").trim();

        const username = String(values.get("username") || "").trim();

        const confirm = String(values.get("confirmPassword") || "");

        if (!firstName || !lastName) {
          setError("نام و نام خانوادگی را وارد کن.");
          return;
        }

        if (username.length < 3 || username.length > 50) {
          setError("نام کاربری باید بین ۳ تا ۵۰ کاراکتر باشد.");
          return;
        }

        if (password.length < 8) {
          setError("رمز عبور باید حداقل ۸ نویسه باشد.");
          return;
        }

        if (password !== confirm) {
          setError("رمز عبور و تکرار آن یکسان نیستند.");
          return;
        }

        // تشخیص ایمیل یا شماره موبایل
        const isEmail = contact.includes("@");

        const csrfToken = await getCsrfToken();
        const response = await fetch("/backend-api/accounts/register/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
          },
          credentials: "include",
          body: JSON.stringify({
            username,
            first_name: firstName,
            last_name: lastName,
            email: isEmail ? contact : null,
            mobile: isEmail ? null : contact,
            password,
            confirm_password: confirm,
          }),
        });

        const result = await getResponseData(response);

        if (!response.ok || !result.success || !result.user) {
          setError(
            Array.isArray(result.message)
              ? result.message.join(" ")
              : result.message || "ثبت‌نام ناموفق بود.",
          );
          return;
        }

        // دریافت اطلاعات کاربر از بک‌اند
        const backendUser = result.user;

        // تبدیل اطلاعات بک‌اند به ساختار User فرانت‌اند
        const user: User = {
          id: String(backendUser.user_id),
          name: `${backendUser.first_name || ""} ${backendUser.last_name || ""}`.trim(),
          contact: backendUser.email || backendUser.mobile || contact,
          email: backendUser.email || "",
          mobile: backendUser.mobile || "",
          username: backendUser.username || "",
          bio: backendUser.biography || "",
          avatar: backendUser.profile_image_url || "",
          joinedAt: backendUser.joined_at || "",
        };

        // ذخیره اطلاعات کاربر در State و Storage
        saveUser(user, values.has("remember"));

        notice("ثبت‌نام با موفقیت انجام شد.");

        // انتقال به پروفایل
        router.push("/profile");
        return;
      }

      // ورود
      const csrfToken = await getCsrfToken();
      const response = await fetch("/backend-api/accounts/login/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfToken,
        },
        credentials: "include",
        body: JSON.stringify({
          identifier: contact,
          password,
        }),
      });

      const result = await getResponseData(response);

      if (!response.ok) {
        setError(
          Array.isArray(result.message)
            ? result.message.join(" ")
            : result.message || "ورود ناموفق بود.",
        );
        return;
      }

      if (!result.user) {
        setError("پاسخ سرور معتبر نیست.");
        return;
      }

      const backendUser = result.user;

      const user: User = {
        id: String(backendUser.user_id),
        name: `${backendUser.first_name || ""} ${
          backendUser.last_name || ""
        }`.trim(),
        contact: backendUser.email || backendUser.mobile || contact,
        email: backendUser.email || "",
        mobile: backendUser.mobile || "",
        username: backendUser.username || "",
        bio: backendUser.biography || "",
        avatar: backendUser.profile_image_url || "",
        joinedAt: backendUser.joined_at || "",
      };

      saveUser(user, values.has("remember"));

      notice("با موفقیت وارد شدی.");

      router.push("/profile");
    } catch (err) {
      console.error("Authentication error:", err);

      setError(
        "ارتباط با سرور برقرار نشد. مطمئن شو بک‌اند و فرانت‌اند اجرا هستند.",
      );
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
              <input name="remember" type="checkbox" defaultChecked />
              مرا به خاطر بسپار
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
            <Link className={styles.link} href="/auth?mode=forgot">
              رمز عبور را فراموش کرده‌ای؟
            </Link>
          </p>
        )}

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}

        {mode === "forgot" && resetSent && (
          <p role="status" className={styles.success}>
            درخواست بازیابی ثبت شد. سرویس ارسال لینک بازنشانی هنوز به بک‌اند
            متصل نشده است.
          </p>
        )}

        <button
          className={`button ${styles.submit}`}
          type="submit"
          disabled={loading}
        >
          {loading
            ? "لطفاً صبر کن..."
            : mode === "login"
              ? "ورود"
              : mode === "register"
                ? "ثبت‌نام"
                : "ارسال لینک بازیابی"}

          <Icon name="arrow" />
        </button>
      </form>

      {mode === "register" && (
        <p className={styles.switch}>
          قبلاً حساب داری؟ <Link href="/auth?mode=login">ورود</Link>
        </p>
      )}

      {mode === "forgot" && (
        <p className={styles.switch}>
          <Link href="/auth?mode=login">بازگشت به ورود</Link>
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
