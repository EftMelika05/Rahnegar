import { apiGet, apiRequest } from "./api-client";
import { postWithCsrf } from "./auth-api";

export type ExecutionStatus = "in_progress" | "completed" | "cancelled";

export type ExecutionItemStatus = "pending" | "completed" | "skipped";

export type ExecutionItem = {
  id: string;
  activityId: string | null;
  placeId: string | null;
  title: string;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number | null;
  kind: string | null;
  sortOrder: number;
  status: ExecutionItemStatus;
  rating: number | null;
  placeName: string | null;
  placeImage: string | null;
  memory: {
    id: string;
    text: string;
    mediaUrl: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ExecutionDay = {
  id: string;
  dayNumber: number;
  date: string;
  items: ExecutionItem[];
};

export type Execution = {
  id: string;
  userId: string;
  planCardId: string;
  title: string;
  totalDays: number;
  startDate: string;
  endDate: string;
  currentDay: number;
  status: ExecutionStatus;
  createdAt: string | null;
  updatedAt: string | null;
  days: ExecutionDay[];
};

type ApiResult<T> = {
  success: boolean;
  message?: string;
} & T;

export type StartExecutionInput = {
  plan_card_id: number | string;
  start_date: string;
};

export async function startExecution(input: StartExecutionInput) {
  const result = await postWithCsrf<
    ApiResult<{
      execution_id: string;
      current_day: number;
      total_days: number;
    }>
  >("executions/start", input);

  if (!result.success || !result.execution_id) {
    throw new Error(result.message || "شروع سفر ناموفق بود.");
  }

  return {
    id: String(result.execution_id),
    currentDay: Number(result.current_day),
    totalDays: Number(result.total_days),
    message: result.message,
  };
}

export async function getActiveExecution(): Promise<Execution | null> {
  const result =
    await apiGet<ApiResult<{ execution: Execution | null }>>(
      "executions/active",
    );

  if (!result.success) {
    throw new Error(result.message || "دریافت سفر فعال ناموفق بود.");
  }

  return result.execution ?? null;
}
export async function getExecution(id: string) {
  if (!/^\d+$/.test(id)) {
    throw new Error("شناسه اجرای سفر معتبر نیست.");
  }

  const result = await apiGet<ApiResult<{ execution: Execution }>>(
    `executions/${id}`,
  );

  if (!result.success || !result.execution) {
    throw new Error(result.message || "دریافت جزئیات سفر ناموفق بود.");
  }

  return result.execution;
}

export async function updateExecutionItem(
  executionId: string,
  itemId: string,
  input: {
    status?: ExecutionItemStatus;
    rating?: number;
  },
) {
  const result = await apiRequest<ApiResult<Record<string, unknown>>>(
    `executions/${executionId}/items/${itemId}`,
    {
      method: "PATCH",
      headers: await csrfHeaders(),
      body: input,
    },
  );

  if (!result.success) {
    throw new Error(result.message || "به‌روزرسانی فعالیت ناموفق بود.");
  }

  return result;
}

async function csrfHeaders(): Promise<HeadersInit> {
  const result = await apiGet<{ csrfToken?: string }>("accounts/csrf");

  if (!result.csrfToken) {
    throw new Error("دریافت CSRF Token ناموفق بود.");
  }

  return { "X-CSRFToken": result.csrfToken };
}

export async function advanceExecution(id: string) {
  const result = await postWithCsrf<ApiResult<{ current_day: number }>>(
    `executions/${id}/advance`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message || "رفتن به روز بعد ناموفق بود.");
  }

  return result;
}

export async function completeExecution(id: string) {
  const result = await postWithCsrf<ApiResult<Record<string, unknown>>>(
    `executions/${id}/complete`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message || "پایان سفر ناموفق بود.");
  }

  return result;
}

export async function cancelExecution(id: string) {
  const result = await postWithCsrf<ApiResult<Record<string, unknown>>>(
    `executions/${id}/cancel`,
    {},
  );

  if (!result.success) {
    throw new Error(result.message || "لغو سفر ناموفق بود.");
  }

  return result;
}
export type ExecutionSummary = {
  id: string;
  planCardId: string;
  title: string;
  totalDays: number;
  startDate: string;
  endDate: string;
  currentDay: number;
  status: ExecutionStatus;
  createdAt: string | null;
  completedActivities: number;
  totalActivities: number;
  completedDays: number;
  progressPercent: number;
};

export async function getMyExecutions(status?: ExecutionStatus) {
  const params = new URLSearchParams({ page_size: "50" });
  if (status) params.set("status", status);
  const query = `?${params.toString()}`;

  const result = await apiGet<
    ApiResult<{
      executions: ExecutionSummary[];
      pagination: {
        page: number;
        page_size: number;
        total_count: number;
        total_pages: number;
      };
    }>
  >(`executions/my${query}`);

  if (!result.success || !result.executions) {
    throw new Error(result.message || "دریافت تاریخچه سفرها ناموفق بود.");
  }

  return result.executions;
}

export type ExpenseCategory = {
  id: string;
  title: string;
};

export type ExecutionExpense = {
  id: string;
  dayId: string;
  dayNumber: number;
  executionItemId: string | null;
  categoryId: string;
  category: string;
  title: string;
  amount: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export async function getExpenseCategories() {
  const result = await apiGet<ApiResult<{ categories: ExpenseCategory[] }>>(
    "executions/expense-categories",
  );

  if (!result.success || !result.categories) {
    throw new Error(result.message || "دریافت دسته‌بندی هزینه‌ها ناموفق بود.");
  }

  return result.categories;
}

export async function getExecutionExpenses(executionId: string) {
  const result = await apiGet<
    ApiResult<{
      expenses: ExecutionExpense[];
      totalAmount: string;
    }>
  >(`executions/${executionId}/expenses`);

  if (!result.success || !result.expenses) {
    throw new Error(result.message || "دریافت هزینه‌ها ناموفق بود.");
  }

  return result;
}

export async function createExecutionExpense(
  executionId: string,
  input: {
    dayId: string;
    categoryId: string;
    amount: number;
    title: string;
    executionItemId?: string | null;
  },
) {
  const result = await postWithCsrf<ApiResult<{ expense: ExecutionExpense }>>(
    `executions/${executionId}/expenses/create`,
    {
      day_id: input.dayId,
      category_id: input.categoryId,
      amount: input.amount,
      title: input.title,
      execution_item_id: input.executionItemId || null,
    },
  );

  if (!result.success || !result.expense) {
    throw new Error(result.message || "ثبت هزینه ناموفق بود.");
  }

  return result.expense;
}

export async function updateExecutionExpense(
  executionId: string,
  expenseId: string,
  input: {
    title?: string;
    amount?: number;
    categoryId?: string;
    executionItemId?: string | null;
  },
) {
  const result = await apiRequest<ApiResult<unknown>>(
    `executions/${executionId}/expenses/${expenseId}`,
    {
      method: "PATCH",
      headers: await csrfHeaders(),
      body: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.amount !== undefined && { amount: input.amount }),
        ...(input.categoryId !== undefined && {
          category_id: input.categoryId,
        }),
        ...(input.executionItemId !== undefined && {
          execution_item_id: input.executionItemId,
        }),
      },
    },
  );

  if (!result.success) {
    throw new Error(result.message || "ویرایش هزینه ناموفق بود.");
  }

  return result;
}

export async function deleteExecutionExpense(
  executionId: string,
  expenseId: string,
) {
  const result = await apiRequest<ApiResult<unknown>>(
    `executions/${executionId}/expenses/${expenseId}/delete`,
    {
      method: "DELETE",
      headers: await csrfHeaders(),
    },
  );

  if (!result.success) {
    throw new Error(result.message || "حذف هزینه ناموفق بود.");
  }

  return result;
}
export async function saveExecutionMemory(
  executionId: string,
  itemId: string,
  input: { text: string; mediaUrl?: string | null },
) {
  const result = await apiRequest<ApiResult<unknown>>(
    `executions/${executionId}/memories/${itemId}`,
    {
      method: "PUT",
      headers: await csrfHeaders(),
      body: {
        text: input.text,
        mediaUrl: input.mediaUrl ?? null,
      },
    },
  );

  if (!result.success) {
    throw new Error(result.message || "ذخیره خاطره ناموفق بود.");
  }

  return result;
}

export async function deleteExecutionMemory(
  executionId: string,
  itemId: string,
) {
  const result = await apiRequest<ApiResult<unknown>>(
    `executions/${executionId}/memories/${itemId}/delete`,
    {
      method: "DELETE",
      headers: await csrfHeaders(),
    },
  );

  if (!result.success) {
    throw new Error(result.message || "حذف خاطره ناموفق بود.");
  }

  return result;
}

export async function uploadExecutionMemoryImage(
  executionId: string,
  itemId: string,
  file: File,
) {
  const formData = new FormData();
  formData.append("image", file);

  const result = await apiRequest<ApiResult<{ mediaUrl: string }>>(
    `executions/${executionId}/memories/${itemId}/upload`,
    {
      method: "POST",
      headers: await csrfHeaders(),
      body: formData,
    },
  );

  if (!result.success || !result.mediaUrl) {
    throw new Error(result.message || "آپلود تصویر ناموفق بود.");
  }

  return result.mediaUrl;
}

