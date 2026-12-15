import {
  catalogPlaces,
  capitalOf,
  supportedProvince,
  provinceOf,
} from "./destinations";
export const brand = "ره‌نگار";
export const fa = (n: number) => n.toLocaleString("fa-IR");
export type MealOption = {
  label: string;
  place?: string;
  title: string;
  distance?: number | null;
  travelMinutes?: number;
  routeSource?: string;
};
export type Activity = {
  id: string;
  title: string;
  day: number;
  time: string;
  endTime?: string;
  duration: string;
  place?: string;
  distance?: number;
  kind?: string;
  travelMinutes?: number;
  routeSource?: string;
  fullDay?: boolean;
  mealOptions?: MealOption[];
  executionItemId?: string;
};
export type Plan = {
  id: string;
  title: string;
  city: string;
  days: number;
  budget: string;
  type: string;
  image: string;
  description: string;
  activities: Activity[];
  start?: string;
  end?: string;
  transport?: string;
  outside?: boolean;
  themes?: string[];
  dayThemes?: string[][];
  author?: string;
  wanted?: string[];
  serverId?: number;
  backendGenerated?: boolean;
  warnings?: string[];
  missingWanted?: { id: string; title: string }[];
};
export type Story = {
  id: string;
  title: string;
  city: string;
  author: string;
  image: string;
  body: string;
  photos?: string[];
  likes: number;
  summary?: string;
  status?: "draft" | "published";
  createdAt?: string;
  publishedAt?: string;
  place?: string;
  trip?: string;
  journal?: { day: number; title: string; text: string; photo?: string }[];
  plan?: Plan;
};
const originalPlaces = [
  {
    id: "masal",
    title: "ییلاق اولسبلنگاه",
    city: "ماسال",
    region: "گیلان",
    kind: "طبیعت",
    image: "masal",
    rating: 4.9,
    lat: 37.346,
    lon: 48.977,
    address: "گیلان، جادهٔ ییلاقی ماسال، اولسبلنگاه",
    description:
      "خانه‌های چوبی روی تپه‌ها و ابرهایی که از میان دره بالا می‌آیند. برای دیدن طلوع، شب را در یکی از اقامتگاه‌های ییلاق بمانید.",
    features: ["مسیر پیاده‌روی", "اقامتگاه محلی", "چشم‌انداز کوهستان"],
  },
  {
    id: "uraman",
    title: "روستای اورامان تخت",
    city: "اورامان",
    region: "کردستان",
    kind: "روستا",
    image: "uraman",
    rating: 4.8,
    lat: 35.253,
    lon: 46.263,
    address: "کردستان، سروآباد، اورامان تخت",
    description:
      "کوچه‌های سنگ‌فرش و خانه‌هایی که پشت‌بامشان حیاط خانهٔ بالادستی است. مسیر را پیاده طی کنید و برای چای در روستا مکث کنید.",
    features: ["بافت پلکانی", "صنایع دستی", "اقامتگاه محلی"],
  },
  {
    id: "eram",
    title: "باغ ارم",
    city: "شیراز",
    region: "فارس",
    kind: "تاریخی",
    image: "eram",
    rating: 4.7,
    lat: 29.636,
    lon: 52.526,
    address: "شیراز، میدان ارم، بلوار ارم",
    description:
      "مسیر آب، سروهای بلند و عمارت قاجاری در یکی از باغ‌های ایرانی ثبت‌شده در میراث جهانی.",
    features: ["باغ گیاه‌شناسی", "مسیر پیاده‌روی", "عمارت تاریخی"],
  },
  {
    id: "forest",
    title: "پارک جنگلی گیسوم",
    city: "تالش",
    region: "گیلان",
    kind: "طبیعت",
    image: "forest",
    rating: 4.6,
    lat: 37.675,
    lon: 49.032,
    address: "گیلان، جادهٔ تالش به انزلی، گیسوم",
    description:
      "جاده‌ای که از میان درخت‌ها می‌گذرد و به ساحل خزر می‌رسد. صبح زود برای پیاده‌روی در هوای خنک مناسب است.",
    features: ["پارکینگ", "مسیر جنگلی", "دسترسی به ساحل"],
  },
  {
    id: "desert",
    title: "کویر کاراکال",
    city: "یزد",
    region: "یزد",
    kind: "طبیعت",
    image: "desert",
    rating: 4.7,
    lat: 31.746,
    lon: 55.333,
    address: "یزد، بافق، صادق‌آباد",
    description:
      "تپه‌های شن روان در حاشیهٔ بافق. غروب، خط سایه‌ها روی شن بلند می‌شود و هوا برای قدم زدن خنک‌تر است.",
    features: ["رصد آسمان", "کمپ گردشگری", "چشم‌انداز غروب"],
  },
  {
    id: "nasir",
    title: "مسجد نصیرالملک",
    city: "شیراز",
    region: "فارس",
    kind: "تاریخی",
    image: "nasir",
    rating: 4.9,
    lat: 29.608,
    lon: 52.548,
    address: "شیراز، محلهٔ گود عربان، خیابان لطفعلی‌خان زند",
    description:
      "نور صبح از پنجره‌های مشبک می‌گذرد و کف شبستان را رنگی می‌کند. بازدید صبحگاهی فرصت بیشتری برای دیدن این نور می‌دهد.",
    features: ["شیشه‌های رنگی", "معماری قاجار", "عکاسی"],
  },
  {
    id: "hafez",
    title: "حافظیه",
    city: "شیراز",
    region: "فارس",
    kind: "تاریخی",
    image: "eram",
    rating: 4.8,
    lat: 29.625,
    lon: 52.558,
    address: "شیراز، خیابان حافظیه",
    description: "آرامگاه حافظ و فضای باغ پیرامون آن.",
    features: ["فضای باز", "معماری ایرانی"],
  },
  {
    id: "vakil",
    title: "بازار وکیل",
    city: "شیراز",
    region: "فارس",
    kind: "خرید",
    image: "nasir",
    rating: 4.7,
    lat: 29.615,
    lon: 52.546,
    address: "شیراز، مرکز تاریخی",
    description: "بازار سنتی برای دیدن صنایع دستی و خرید سوغات.",
    features: ["صنایع دستی", "بازار سرپوشیده"],
  },
  {
    id: "delgosha",
    title: "باغ دلگشا",
    city: "شیراز",
    region: "فارس",
    kind: "طبیعت",
    image: "eram",
    rating: 4.6,
    lat: 29.623,
    lon: 52.584,
    address: "شیراز، بلوار بوستان",
    description: "باغ ایرانی و فرصتی برای قدم‌زدن در فضای باز.",
    features: ["فضای سبز", "پیاده‌روی"],
  },
  {
    id: "persepolis",
    title: "تخت جمشید",
    city: "مرودشت",
    region: "فارس",
    kind: "تاریخی",
    image: "commons-persepolis",
    rating: 4.9,
    lat: 29.935,
    lon: 52.891,
    address: "فارس، مرودشت",
    description:
      "مجموعه تاریخی هخامنشی خارج از شیراز؛ برای این بازدید زمان بیشتری در نظر بگیر.",
    features: ["بازدید تاریخی", "خارج شهر"],
  },
  {
    id: "yazd-old",
    title: "بافت تاریخی یزد",
    city: "یزد",
    region: "یزد",
    kind: "تاریخی",
    image: "desert",
    rating: 4.8,
    lat: 31.899,
    lon: 54.369,
    address: "یزد، مرکز تاریخی",
    description: "کوچه‌های خشتی و معماری کویری.",
    features: ["پیاده‌روی", "معماری سنتی"],
  },
];
// Description belongs to the Place–Facility association, not to the facility name.
export type PlaceFacility = { name: string; description?: string };
const facilityDescriptions: Record<string, Record<string, string>> = {
  masal: {
    "مسیر پیاده‌روی": "مسیرهای تپه‌ای پیرامون ییلاق",
    "اقامتگاه محلی": "خانه‌های چوبی ییلاق",
    "چشم‌انداز کوهستان": "چشم‌انداز تپه‌ها و دره‌ها",
  },
  uraman: {
    "بافت پلکانی": "خانه‌ها و کوچه‌های پلکانی روستا",
    "صنایع دستی": "فروشگاه‌های محلی",
  },
  eram: {
    "مسیر پیاده‌روی": "مسیرهای باغ در کنار جوی آب و سروها",
    "عمارت تاریخی": "عمارت قاجاری",
  },
  forest: {
    پارکینگ: "ظرفیت پارکینگ هنوز ثبت نشده است.",
    "مسیر جنگلی": "مسیر میان درختان تا ساحل",
    "دسترسی به ساحل": "مسیر منتهی به ساحل خزر",
  },
  desert: { "چشم‌انداز غروب": "تپه‌های شنی با چشم‌انداز غروب" },
  nasir: {
    "شیشه‌های رنگی": "پنجره‌های مشبک شبستان",
    عکاسی: "شرایط و محدودیت‌های عکاسی هنوز ثبت نشده است.",
  },
  vakil: { "صنایع دستی": "محل خرید صنایع دستی و سوغات" },
  delgosha: { پیاده‌روی: "مسیرهای فضای باز باغ" },
};
export const places = [
  ...originalPlaces
    .filter((p) => supportedProvince(p.region))
    .map((p) => ({ ...p, approximateLocation: false })),
  ...catalogPlaces,
].map((p) => ({
  ...p,
  facilities: p.features.map(
    (name): PlaceFacility => ({
      name,
      description: facilityDescriptions[p.id]?.[name],
    }),
  ),
  financialLevel: ["masal", "forest", "hafez", "vakil", "yazd-old"].includes(
    p.id,
  )
    ? "اقتصادی"
    : ["desert", "uraman"].includes(p.id)
      ? "لوکس"
      : "معمولی",
  outsideCity: p.city !== capitalOf(p.region),
}));
const originalPlans: Plan[] = [
  {
    id: "gilan",
    title: "دو روز میان ابرهای گیلان",
    city: "گیلان",
    outside: true,
    days: 2,
    budget: "اقتصادی",
    type: "دوستانه",
    image: "masal",
    description:
      "از ارتفاعات ماسال تا راه جنگلی گیسوم، دو روز برای پیاده‌روی و شب‌مانی در ییلاق.",
    activities: [
      {
        id: "g1",
        title: "طلوع در اولسبلنگاه",
        day: 1,
        time: "07:30",
        duration: "۲ ساعت",
        place: "masal",
      },
      {
        id: "g2",
        title: "ناهار محلی و استراحت در کلبه",
        day: 1,
        time: "13:00",
        duration: "۲ ساعت",
      },
      {
        id: "g3",
        title: "پیاده‌روی در گیسوم",
        day: 2,
        time: "09:00",
        duration: "۳ ساعت",
        place: "forest",
      },
    ],
  },
  {
    id: "shiraz",
    title: "آخر هفته در باغ‌های شیراز",
    city: "فارس",
    days: 2,
    budget: "معمولی",
    type: "دونفره",
    image: "eram",
    description: "دو صبح آرام بین باغ ارم و شبستان رنگی نصیرالملک.",
    activities: [
      {
        id: "sh1",
        title: "قدم‌زدن در باغ ارم",
        day: 1,
        time: "10:00",
        duration: "۲ ساعت",
        place: "eram",
      },
      {
        id: "sh2",
        title: "تماشای نور صبح در نصیرالملک",
        day: 2,
        time: "08:30",
        duration: "۹۰ دقیقه",
        place: "nasir",
      },
    ],
  },
  {
    id: "kurdistan",
    title: "یک روز در کوچه‌های اورامان",
    city: "اورامان",
    days: 1,
    budget: "معمولی",
    type: "خانوادگی",
    image: "uraman",
    description: "گشت پیاده در بافت پلکانی و فرصت خرید از هنرمندان روستا.",
    activities: [
      {
        id: "k1",
        title: "گشت در بافت پلکانی",
        day: 1,
        time: "09:00",
        duration: "۲ ساعت",
        place: "uraman",
      },
      {
        id: "k2",
        title: "بازدید از مغازه‌های صنایع دستی",
        day: 1,
        time: "12:00",
        duration: "۱ ساعت",
        place: "uraman",
      },
    ],
  },
];
const starterRoutes: {
  id: string;
  city: string;
  title: string;
  stops: string[];
}[] = [
  {
    id: "tehran-city",
    city: "تهران",
    title: "یک روز در تهران تاریخی",
    stops: ["golestan", "national-museum"],
  },
  {
    id: "rasht-city",
    city: "گیلان",
    title: "گشت شهری رشت",
    stops: ["rasht-square", "rasht-bazaar"],
  },
  {
    id: "mashhad-city",
    city: "خراسان رضوی",
    title: "یک روز در مشهد",
    stops: ["imam-reza", "nader-museum"],
  },
  {
    id: "kerman-city",
    city: "کرمان",
    title: "از بازار تا تاریخ کرمان",
    stops: ["ganjali", "jabalieh"],
  },
  {
    id: "kerman-bam",
    city: "کرمان",
    title: "یک روز برای بازدید ارگ بم",
    stops: ["arg-bam"],
  },
  {
    id: "isfahan-city",
    city: "اصفهان",
    title: "نقش جهان و چهل‌ستون",
    stops: ["naqsh-jahan", "chehel-sotun"],
  },
];
export const plans: Plan[] = [
  ...originalPlans.filter((p) => supportedProvince(p.city)),
  ...starterRoutes.map((r) => ({
    id: r.id,
    title: r.title,
    city: r.city,
    days: 1,
    budget: "معمولی",
    type: "دوستانه",
    image: places.find((p) => p.id === r.stops[0])?.image || "hero",
    description:
      "پلن نمونه قابل شخصی‌سازی؛ ساعت بازدید و زمان رفت‌وآمد نیازمند بررسی است.",
    outside: r.stops.some((id) => places.find((p) => p.id === id)?.outsideCity),
    activities: r.stops.map((id, i) => ({
      id: r.id + "-" + i,
      title: places.find((p) => p.id === id)?.title || "بازدید",
      day: 1,
      time: i === 0 ? "09:30" : "14:00",
      duration: "۲ ساعت",
      place: id,
      kind: "گردش",
    })),
  })),
];
const originalStories: Story[] = [
  {
    id: "clouds",
    title: "صبحی که ابرها زیر پایمان بودند",
    city: "ماسال",
    author: "نگار رستمی",
    image: "masal",
    body: "هنوز آفتاب از پشت کوه بیرون نیامده بود که از کلبه بیرون زدیم. ابرها آرام از دره بالا می‌آمدند و صداهای روستا از دور شنیده می‌شد.\n\nچای را کنار پنجره خوردیم و وقتی هوا روشن‌تر شد، راه باریک پشت کلبه را تا تپهٔ بعدی دنبال کردیم.",
    likes: 24,
    publishedAt: "2026-12-04T09:00:00.000Z",
    createdAt: "2026-12-04T09:00:00.000Z",
    place: "masal",
  },
  {
    id: "stone",
    title: "یک بعدازظهر در کوچه‌های سنگی",
    city: "اورامان",
    author: "آرمان صادقی",
    image: "uraman",
    body: "از پله‌ای به پلهٔ بعدی رفتیم و هر بار روستا از زاویه‌ای تازه پیدا شد. کنار یکی از خانه‌ها برای چای ایستادیم. صاحب‌خانه ما را تا جایی برد که می‌شد همهٔ سقف‌ها را از بالا دید.",
    likes: 18,
    publishedAt: "2026-12-02T09:00:00.000Z",
    createdAt: "2026-12-02T09:00:00.000Z",
    place: "uraman",
  },
  {
    id: "sands",
    title: "رد پاها تا غروب دوام نیاوردند",
    city: "یزد",
    author: "سارا نوری",
    image: "desert",
    body: "پیش از غروب به بالای تپه رسیدیم. باد آرام از روی شن می‌گذشت و رد قدم‌های چند دقیقه پیش را پاک می‌کرد. ماندیم تا آخرین خط نور هم محو شود.",
    likes: 12,
    publishedAt: "2026-11-29T09:00:00.000Z",
    createdAt: "2026-11-29T09:00:00.000Z",
    place: "desert",
  },
];

export const stories: Story[] = [
  ...originalStories.filter((s) => supportedProvince(s.city)),
  ...[
    {
      id: "sample-tehran",
      title: "در قلب تهران قدیم",
      city: "تهران",
      place: "golestan",
      body: "یک نمونه روایت از گردش در بافت تاریخی تهران، دیدن معماری کاخ گلستان و قدم‌زدن در راسته‌های بازار.",
    },
    {
      id: "sample-isfahan",
      title: "از میدان تا پل",
      city: "اصفهان",
      place: "naqsh-jahan",
      body: "یک نمونه روایت از میدان نقش جهان، تماشای کاشی‌کاری‌ها و قدم‌زدن در مسیرهای تاریخی شهر.",
    },
    {
      id: "sample-shiraz",
      title: "صبحی میان باغ و رنگ",
      city: "شیراز",
      place: "nasir",
      body: "یک نمونه روایت از صبح در شبستان رنگی و قدم‌زدن در باغ‌های شیراز؛ برای دیدن نور صبح زودتر راه افتادیم.",
    },
    {
      id: "sample-bam",
      title: "در میان دیوارهای خشتی",
      city: "بم",
      place: "arg-bam",
      body: "یک نمونه روایت از بازدید مجموعه تاریخی ارگ بم و آشنایی با معماری خشتی منطقه.",
    },
    {
      id: "sample-mashhad",
      title: "یادگاری از خراسان",
      city: "مشهد",
      place: "nader-museum",
      body: "یک نمونه روایت از گشت شهری مشهد، بازدید از باغ آرامگاه نادرشاه و مرور تاریخ خراسان.",
    },
  ].map((x) => ({
    ...x,
    author: "ره‌نگار · روایت نمونه",
    image: places.find((p) => p.id === x.place)?.image || "hero",
    likes: 0,
    status: "published" as const,
    createdAt: "2026-12-01T09:00:00Z",
    publishedAt: "2026-12-01T09:00:00Z",
  })),
];
