"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ApiStatus } from "../ui/ApiStatus";

export function BackendBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const unavailable: [RegExp, string][] = [
    [/^\/panel(?:$|\/(?!plancards\/new\/?$|runs\/\d+\/?$))/, "پنل کاربری"],
    [/^\/travelogues(\/|$)/, "سفرنامه‌ها"],
  ];

  const item = unavailable.find(([pattern]) => pattern.test(pathname));

  if (!item) return <>{children}</>;

  return (
    <div className="wrap page">
      <h1>{item[1]}</h1>
      <ApiStatus empty="این بخش منتظر اتصال API بک‌اند است؛ اطلاعات آزمایشی جایگزین نمی‌شود." />
      <Link href="/builder" className="button secondary">
        ساخت برنامه سفر
      </Link>
    </div>
  );
}
