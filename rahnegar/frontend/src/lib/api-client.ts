
const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "/backend-api";

const SERVER_API_URL =
  process.env.DJANGO_API_URL || "http://127.0.0.1:8000/api";

type ApiParams = Record<
  string,
  string | number | boolean | null | undefined
>;

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  params?: ApiParams;
  body?: unknown;
  headers?: HeadersInit;
  cache?: RequestCache;
  signal?: AbortSignal;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const baseUrl =
    typeof window === "undefined"
      ? SERVER_API_URL
      : PUBLIC_API_URL;

  const cleanPath = path.replace(/^\/+|\/+$/g, "");

  const query = new URLSearchParams();

  Object.entries(options.params || {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== "") {
      query.append(key, String(value));
    }
  });

  const queryString = query.toString();

  const [cleanEndpoint, pathQuery] = cleanPath.split("?");
  const finalQuery = new URLSearchParams(pathQuery || "");

  query.forEach((value, key) => {
    finalQuery.append(key, value);
  });

  const finalQueryString = finalQuery.toString();

  const url =
    `${baseUrl.replace(/\/+$/, "")}/${cleanEndpoint}/` +
    (finalQueryString ? `?${finalQueryString}` : "");

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  let body: BodyInit | undefined;

  if (options.body !== undefined) {
    if (isFormData || typeof options.body === "string") {
      body = options.body as BodyInit;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(options.body);
    }
  }

  const response = await fetch(url, {
    method: options.method || "GET",
    headers,
    body,
    cache: options.cache || "no-store",
    credentials: "include",
    signal: options.signal,
  });

  const responseText = await response.text();

  let data: unknown = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    let message = `خطای سرور: ${response.status}`;

    if (data && typeof data === "object") {
      const errorData = data as Record<string, unknown>;

      if (typeof errorData.message === "string") {
        message = errorData.message;
      } else if (Array.isArray(errorData.message)) {
        message = errorData.message.join(" ");
      } else if (typeof errorData.error === "string") {
        message = errorData.error;
      } else if (typeof errorData.detail === "string") {
        message = errorData.detail;
      }
    }

    throw new ApiError(message, response.status, data);
  }

  if (typeof data === "string") {
    throw new ApiError("پاسخ سرور JSON معتبر نیست.", response.status, null);
  }
  return data as T;
}

export function apiGet<T>(
  path: string,
  params?: ApiParams
) {
  return apiRequest<T>(path, {
    method: "GET",
    params,
  });
}

export function apiPost<T>(
  path: string,
  body?: unknown
) {
  return apiRequest<T>(path, {
    method: "POST",
    body,
  });
}

export function apiPut<T>(
  path: string,
  body?: unknown
) {
  return apiRequest<T>(path, {
    method: "PUT",
    body,
  });
}

export function apiPatch<T>(
  path: string,
  body?: unknown
) {
  return apiRequest<T>(path, {
    method: "PATCH",
    body,
  });
}

export function apiDelete<T>(
  path: string,
  params?: ApiParams
) {
  return apiRequest<T>(path, {
    method: "DELETE",
    params,
  });
}
