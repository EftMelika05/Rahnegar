import Link from "next/link";
import { Compass, Menu, UserRound } from "lucide-react";

const navItems = [
  { label: "کشف تجربه‌ها", href: "#experiences" },
  { label: "دسته‌بندی‌ها", href: "#categories" },
  { label: "پیشنهاد هوشمند", href: "#smart-planner" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#e3e8de] bg-[#f4f6ee]/95 backdrop-blur">
      <div className="container-page flex h-[76px] items-center justify-between gap-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="صفحه اصلی">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-[#304b38] text-white">
            <Compass size={22} />
          </span>
          <span className="text-lg font-black tracking-tight text-[#304b38]">
            نام پروژه
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#657466] transition hover:text-[#304b38]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="#login"
            className="hidden items-center gap-2 rounded-xl border border-[#dce8d2] px-4 py-2.5 text-sm font-semibold text-[#304b38] transition hover:bg-[#dce8d2] sm:flex"
          >
            <UserRound size={17} />
            ورود / ثبت‌نام
          </Link>
          <button
            type="button"
            aria-label="باز کردن منو"
            className="flex size-10 items-center justify-center rounded-xl border border-[#e3e8de] text-[#304b38] md:hidden"
          >
            <Menu size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
