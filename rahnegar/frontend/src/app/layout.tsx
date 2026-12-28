import type { Metadata } from 'next';
import '@fontsource-variable/vazirmatn';
import './globals.css';
import '@/styles/globals.css';
import '@/styles/legacy.css';
import { Provider } from '@/lib/state';
import {Shell} from '@/components/layout/Shell';
export const metadata: Metadata = { title: 'ره‌نگار | کشف ایران و برنامه‌ریزی سفر', description: 'مقصدهای ایران، برنامه‌های آماده و روایت مسافران در ره‌نگار.' };
export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="fa" dir="rtl"><body><Provider><Shell>{children}</Shell></Provider></body></html>;
}
