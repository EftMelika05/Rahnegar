"use client";
import Link from "next/link";
import {
  UserRoundPlus,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Footprints,
  Trophy,
} from "lucide-react";
import styles from "./Home.module.css";
import { fa } from "@/lib/data";
import {getPlaces} from "@/lib/places-api";
import {getPublicPlans} from "@/lib/plans-api";
import {useApiResource} from "@/lib/use-api-resource";
import {ApiStatus} from "@/components/ui/ApiStatus";
import {listStories} from "@/lib/travelogues-api";
import {useStore} from "@/lib/state";
import {StoryPost} from "@/components/travelogues/StoryPost";
import {GalleryCard} from "@/components/plans/PlanList";
import {
  Action,
  Icon,
  Picture,
  PlaceCard,
  Section,
} from "@/components/ui";
export function Home() {
  const placeResource=useApiResource("home-places",signal=>getPlaces({},signal));
  const planResource=useApiResource("home-plans",signal=>getPublicPlans({},signal));
  const {data}=useStore();
  const storyResource=useApiResource(`home-stories:${data.user?.id||""}`,signal=>listStories({page_size:3},signal));
  const places=placeResource.data||[],plans=planResource.data?.plans||[];
  return (
    <>
      <section
        className={`hero wrap ${styles.hero}`}
        aria-labelledby="home-hero-title"
      >
        <Picture
          image="hero"
          alt="چشم‌اندازی از طبیعت ایران"
          className={styles.heroImage}
        />
        <div className={styles.heroShade} aria-hidden="true" />
        <div className={styles.heroCopy}>
          <p className={styles.heroEyebrow}>
            کشف کن، تجربه کن، به اشتراک بگذار
          </p>
          <h1 id="home-hero-title">
            ماجراجویی بعدی‌ات
            <br />
            <em>از اینجا شروع می‌شه!</em>
          </h1>
          <p className={styles.heroDescription}>
            مکان‌های تازه کشف کن، تجربه‌های متفاوت بساز و با کمک ره‌نگار، سفر
            بعدی‌ات رو هوشمندانه برنامه‌ریزی کن.
          </p>
          <Action href="/ai-suggest">
            پیشنهاد هوشمند <Icon name="arrow" />
          </Action>
        </div>
      </section>
      <div className="wrap">
        <section className={styles.journey} aria-labelledby="journey-title">
          <header className={styles.journeyHeading}>
            <span className={styles.journeyOrnament} aria-hidden="true">
              <span />
              <Sparkles size={19} strokeWidth={1.5} />
              <span />
            </span>
            <h2 id="journey-title">مسیر ماجراجویی با ره‌نگار</h2>
            <p>از انتخاب مقصد تا ثبت خاطرات، همراهت هستیم.</p>
          </header>
          <div className={styles.journeyCard}>
            {[
              {
                n: 1,
                title: "ثبت‌نام کن",
                desc: "به جمع ره‌نگاری‌ها بپیوند",
                href: "/auth",
                Icon: UserRoundPlus,
              },
              {
                n: 2,
                title: "مقصدت رو انتخاب کن",
                desc: "مقصد و زمان سفرت رو مشخص کن",
                href: "/builder",
                Icon: MapPin,
              },
              {
                n: 3,
                title: "جزئیات رو تعیین کن",
                desc: "سبک سفر و سطح هزینه رو انتخاب کن",
                href: "/builder",
                Icon: SlidersHorizontal,
              },
              {
                n: 4,
                title: "پیشنهادات رو ببین",
                desc: "پلن پیشنهادی ره‌نگار رو دریافت کن",
                href: "/ai-suggest",
                Icon: Sparkles,
              },
              {
                n: 5,
                title: "آماده سفر شو",
                desc: "پلنت رو تغییر بده و به سفر برو",
                href: "/plans",
                Icon: Footprints,
              },
              {
                n: 6,
                title: "تجربیات رو به اشتراک بذار",
                desc: "خاطرات سفرت رو منتشر کن",
                href: "/explore",
                Icon: Trophy,
              },
            ].map(({ n, title, desc, href, Icon: StepIcon }) => (
              <Link className={styles.journeyStep} href={href} key={n}>
                <span className={styles.journeyIcon}>
                  <StepIcon size={27} strokeWidth={1.55} />
                  <span className={styles.journeyNumber}>{fa(n)}</span>
                </span>
                <strong>{title}</strong>
                <span className={styles.journeyDescription}>{desc}</span>
              </Link>
            ))}
          </div>
        </section>
        <Section title="مقصدهایی برای کشف" href="/places">
          <ApiStatus loading={placeResource.loading} error={placeResource.error} empty={placeResource.data?.length===0?"هنوز مکانی در دیتابیس ثبت نشده است.":""} retry={placeResource.retry}/>
          <div className="destination-mosaic">
            {places.slice(0, 4).map((p) => (
              <Link className="mosaic-tile" key={p.id} href={"/places/" + p.id}>
                <Picture image={p.image} alt={p.title} />
                <div>
                  <span>
                    {p.region} / {p.kind}
                  </span>
                  <h3>{p.title}</h3>
                  <span>مشاهده مقصد ←</span>
                </div>
              </Link>
            ))}
          </div>
        </Section>
        <aside className="planning-feature">
          <div className="planning-copy">
            <span className="eyebrow">برنامه‌ای مخصوص تو</span>
            <h2>
              راه خودت را
              <br />
              روی نقشه پیدا کن.
            </h2>
            <p>
              مقصد، مدت سفر و علاقه‌هات رو انتخاب کن؛ یک برنامه روزبه‌روز بساز و
              هر جا خواستی تغییرش بده.
            </p>
            <Action href="/builder">
              ساخت پلن اختصاصی <Icon name="arrow" />
            </Action>
            <div className="planning-tags">
              <span>انتخاب مقصد</span>
              <span>زمان‌بندی روزانه</span>
              <span>ویرایش آزاد</span>
            </div>
          </div>
          <div className="planning-image">
            <Picture image="forest" />
            <div className="mini-itinerary">
              <span className="eyebrow">مراحل ساخت برنامه</span>
              {["انتخاب مقصد", "تعیین علاقه‌ها", "دریافت برنامه از همسفر"].map(
                (x, i) => (
                  <div key={x}>
                    <span className="step-icon">{fa(i + 1)}</span>
                    <strong>{x}</strong>
                  </div>
                ),
              )}
            </div>
          </div>
        </aside>
        <Section title="پلن‌کارت‌های منتخب" href="/plans">
          <ApiStatus loading={planResource.loading} error={planResource.error} empty={planResource.data?.plans.length===0?"هنوز پلن عمومی ثبت نشده است.":""} retry={planResource.retry}/>
          <div className={styles.plans}>
            {plans.slice(0,3).map((p) => (
              <GalleryCard key={p.id} plan={p} />
            ))}
          </div>
        </Section>
        <Section title="روایت‌هایی از دل سفر" href="/explore">
          <ApiStatus loading={storyResource.loading} error={storyResource.error} empty={storyResource.data?.travelogues.length===0?"هنوز سفرنامه‌ای منتشر نشده است.":""} retry={storyResource.retry}/>
          <div className={styles.stories}>
            {storyResource.data?.travelogues.map((x) => <StoryPost key={x.id} story={x} />)}
          </div>
        </Section>
        <p style={{fontSize:".75rem",marginBlock:"1rem"}}><a href="/image-credits.txt" target="_blank" rel="noreferrer">منابع و مجوز تصاویر</a></p>
      </div>
    </>
  );
}
