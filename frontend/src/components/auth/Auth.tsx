"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { uid, useStore, type User } from "@/lib/state";
import { AuthShell } from "./AuthShell";
import styles from "./Auth.module.css";
import { Icon } from "@/components/ui";

type Mode = "login" | "register" | "forgot";

const contactPattern = /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+98|0)9\d{9})$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function modeFromParam(value: string | null): Mode {
  if (value === "register") return "register";
  if (value === "forgot") return "forgot";
  return "login";
}

function toLatinDigits(value: string) {
  return value.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)));
}

export function Auth() {
  const router = useRouter();
  const params = useSearchParams();
  const { update, notice } = useStore();
  const mode = modeFromParam(params.get("mode"));
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);

  function go(next: Mode) {
    setError("");
    setShow(false);
    if (next !== "forgot") setResetSent(false);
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

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);

    if (mode === "forgot") {
      const email = toLatinDigits(String(values.get("email") || "").trim());
      if (!emailPattern.test(email)) {
        setError("یک ایمیل معتبر وارد کن.");
        setResetSent(false);
        return;
      }
      setError("");
      setResetSent(true);
      return;
    }

    if (mode === "register") {
      const firstName = String(values.get("firstName") || "").trim();
      const lastName = String(values.get("lastName") || "").trim();
      const username = String(values.get("username") || "").trim();
      const email = toLatinDigits(String(values.get("email") || "").trim());
      const password = String(values.get("password") || "");
      const confirm = String(values.get("confirmPassword") || "");
      if (!firstName || !lastName) {
        setError("نام و نام خانوادگی را وارد کن.");
        return;
      }
      if (username.length < 3) {
        setError("نام کاربری باید حداقل ۳ نویسه باشد.");
        return;
      }
      if (!emailPattern.test(email)) {
        setError("یک ایمیل معتبر وارد کن.");
        return;
      }
      if (password.length < 6) {
        setError("رمز عبور باید حداقل ۶ نویسه باشد.");
        return;
      }
      if (password !== confirm) {
        setError("رمز عبور و تکرار آن یکسان نیستند.");
        return;
      }
      const user: User = {
        name: `${firstName} ${lastName}`,
        contact: email,
        email,
        mobile: '',
        username,
        bio: "",
        id: uid(),
        joinedAt: new Date().toISOString(),
      };
      saveUser(user, values.has("remember"));
      notice("پروفایل نمایشی ساخته شد.");
      router.push("/profile");
      return;
    }

    const contact = toLatinDigits(String(values.get("contact") || "").trim());
    if (!contactPattern.test(contact)) {
      setError("ایمیل یا شماره موبایل معتبر وارد کن.");
      return;
    }
    const user: User = {
      name: "مسافر ره‌نگار",
      contact,
      email: contact.includes("@") ? contact : "",
      mobile: /^(?:\\+98|0)9\\d{9}$/.test(contact) ? contact : "",
      bio: "",
      id: uid(),
      joinedAt: new Date().toISOString(),
    };
    saveUser(user, values.has("remember"));
    notice("وارد نسخهٔ نمایشی شدی.");
    router.push("/profile");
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
                required
                dir="ltr"
              />
            </label>
            <label>
              ایمیل
              <input
                name="email"
                type="email"
                placeholder="name@example.com"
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
              autoComplete="username"
              required
              dir="ltr"
              placeholder="name@example.com"
            />
          </label>
        )}
        {mode === "forgot" && (
          <label>
            ایمیل
            <input
              name="email"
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
              minLength={6}
              required
              dir="ltr"
              placeholder="حداقل ۶ نویسه"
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
              minLength={6}
              required
              dir="ltr"
              placeholder="رمز عبور را دوباره وارد کن"
            />
          </label>
        )}
        {mode === "login" && (
          <div className="row spread">
            <label className="check">
              <input name="remember" type="checkbox" defaultChecked /> مرا به
              خاطر بسپار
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
              <input name="remember" type="checkbox" defaultChecked /> مرا به
              خاطر بسپار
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
            متصل نشده است؛ وقتی این بخش آماده شود، لینک به همین ایمیل فرستاده
            می‌شود.
          </p>
        )}
        <button className={`button ${styles.submit}`}>
          {mode === "login"
            ? "ورود"
            : mode === "register"
              ? "ثبت‌نام"
              : "ارسال لینک بازیابی"}{" "}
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
