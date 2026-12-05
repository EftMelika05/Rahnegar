import {digits,jalaliParts,todayISO} from '@/lib/jalali';
import Link from "next/link";
import { Compass } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[#e3e8de] bg-white">
      <div className="container-page flex flex-col gap-6 py-9 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-black text-[#304b38]">
            <Compass size={20} />
            نام پروژه
          </Link>
          <p className="mt-2 text-sm text-[#788477]">
            تجربه‌های تازه، کشف‌های تازه؛ از کرمان شروع کنیم.
          </p>
        </div>
        <p className="text-xs text-[#788477]">
          © {digits(jalaliParts(todayISO())!.year)} — تمامی حقوق محفوظ است.
        </p>
      </div>
    </footer>
  );
}
