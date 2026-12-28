import { apiGet, apiRequest } from "./api-client";
import type { User } from "./state";
// Login/register/CSRF paths are taken from the supplied melika frontend, not enabled in main yet.
export async function postWithCsrf<T>(path: string, body: unknown): Promise<T> {
  const result = await apiRequest<{ csrfToken: string }>("accounts/csrf");
  if (!result?.csrfToken)
    throw Error("سرویس امنیتی حساب کاربری هنوز در دسترس نیست.");
  return apiRequest<T>(path, {
    method: "POST",
    headers: { "X-CSRFToken": result.csrfToken },
    body,
  });
}
type AccountResponse = {
  success?: boolean;
  message?: string;
  user?: {
    user_id: number | string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
    email?: string;
    mobile?: string;
    username?: string;
    biography?: string;
    profile_image_url?: string;
    joined_at?: string;
  };
};
export async function authenticate(
  mode: "login" | "register",
  body: unknown,
): Promise<User> {
  const result = await postWithCsrf<AccountResponse>(`accounts/${mode}`, body),
    u = result?.user;
  if (
    result?.success === false ||
    !u ||
    !Number.isSafeInteger(Number(u.user_id)) ||
    Number(u.user_id) <= 0
  )
    throw Error(result?.message || "پاسخ ورود از سرور معتبر نیست.");
  return {
    id: String(u.user_id),
    name:
      u.full_name ||
      `${u.first_name || ""} ${u.last_name || ""}`.trim() ||
      u.username ||
      "",
    contact: u.email || u.mobile || "",
    email: u.email || "",
    mobile: u.mobile || "",
    username: u.username,
    bio: u.biography || "",
    avatar: u.profile_image_url || "",
    joinedAt: u.joined_at,
  };
}
export async function getCurrentUser(): Promise<User | null> {
  const result = await apiGet<AccountResponse>("accounts/profile");

  const u = result?.user;

  if (
    result?.success === false ||
    !u ||
    !Number.isSafeInteger(Number(u.user_id)) ||
    Number(u.user_id) <= 0
  ) {
    return null;
  }

  return {
    id: String(u.user_id),
    name:
      u.full_name ||
      `${u.first_name || ""} ${u.last_name || ""}`.trim() ||
      u.username ||
      "",
    contact: u.email || u.mobile || "",
    email: u.email || "",
    mobile: u.mobile || "",
    username: u.username,
    bio: u.biography || "",
    avatar: u.profile_image_url || "",
    joinedAt: u.joined_at,
  };
}
export async function logoutCurrentUser(): Promise<void> {
  const result = await postWithCsrf<{
    success?: boolean;
    message?: string;
  }>("accounts/logout", {});

  if (!result?.success) {
    throw new Error(result?.message || "خروج از حساب ناموفق بود.");
  }
}
/** Any state-changing request: fetches the CSRF token, then sends it. */
export async function csrfRequest<T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const { csrfToken } = await apiRequest<{ csrfToken: string }>("accounts/csrf");
  return apiRequest<T>(path, { method, headers: { "X-CSRFToken": csrfToken }, body });
}
