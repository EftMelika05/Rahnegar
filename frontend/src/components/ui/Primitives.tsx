"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { brand, fa, type Story, type Plan, places } from "@/lib/data";
import { toggle, uid, useStore } from "@/lib/state";
const paths: Record<string, ReactNode> = {
  mountain: <path d="m2 19 7-11 4 6 3-9 6 14H2Zm5-8 2 2 2-2m3-1 2 2 2-2" />,
  pin: (
    <>
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" />
    </>
  ),
  "arrow-left": <path d="M20 12H4m7-7-7 7 7 7" />,
  "map-pin": <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/><path d="M12 7v5l3 2"/></>,
  footprints: <><ellipse cx="7" cy="7" rx="3" ry="4"/><ellipse cx="17" cy="15" rx="3" ry="4"/><path d="m5 13 3 1m8 6 3 1"/></>,
  arrow: <path d="M20 12H4m7-7-7 7 7 7" />,
  bookmark: <path d="M6 4h12v17l-6-4-6 4V4Z" />,
  heart: (
    <path d="M20.8 5.7a5 5 0 0 0-7.1 0L12 7.4l-1.7-1.7a5 5 0 0 0-7.1 7.1l1.7 1.7L12 21l7.1-6.5 1.7-1.7a5 5 0 0 0 0-7.1Z" />
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  "user-round": (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </>
  ),
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  map: (
    <>
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
      <path d="M9 3v15m6-12v15" />
    </>
  ),
  "notebook-pen": (
    <>
      <path d="M4 4h11a2 2 0 0 1 2 2v4" />
      <path d="M4 4v16h8" />
      <path d="M8 8h5M8 12h4" />
      <path d="m16 15 4-4 2 2-4 4-3 1 1-3Z" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
const commonsPhotos:Record<string,{file:string;credit:string}>={
 'commons-bam':{file:'Arg-e Bam Spring 2025 01.jpg',credit:'10-shahramsalimi · CC BY-SA 4.0'},
 'commons-nader':{file:'موزه و آرامگاه نادر شاه افشار در شهر مشهد.jpg',credit:'Mostafameraji · CC BY 4.0'},
 'commons-ganjali':{file:'Ganjali Khan Complex, Kerman.jpg',credit:'Bernard Gagnon · Wikimedia Commons'},
 'commons-persepolis':{file:'Gate of All Nations, Persepolis, Iran.jpg',credit:'4009dayton · CC BY-SA 4.0'},
 'commons-golestan':{file:'The Golestan Palace.jpg',credit:'Moe Alian · CC BY-SA 4.0'},
 'commons-rasht':{file:'Rasht Municipality Square.jpg',credit:'Damavand2024 · CC BY-SA 4.0'},
 'commons-isfahan':{file:'Naqshe jahan SQ.jpg',credit:'Armindvd · CC BY-SA 4.0'},
 'commons-mashhad':{file:"Imam Reza's holy shrine.jpg",credit:'AronSimonEli · CC BY 4.0'},
};
export function Picture({
  image,
  alt = "",
  className = "",
}: {
  image: string;
  alt?: string;
  className?: string;
}) {
  const remote=commonsPhotos[image];
  const source=/^https?:\/\//i.test(image)||image.startsWith('/media/')||image.startsWith('data:image/')?image:remote?'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(remote.file)+'?width=960':'/images/'+image+'.webp';
  return (
    <img className={className} src={source} alt={alt} title={remote?remote.credit:undefined} onError={e=>{if(!e.currentTarget.src.endsWith('/images/catalog-culture.webp'))e.currentTarget.src='/images/catalog-culture.webp';}} />
  );
}
export function Action({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link className={"button" + (secondary ? " secondary" : "")} href={href}>
      {children}
    </Link>
  );
}
export function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        {eyebrow && (
          <div className="eyebrow">
            <i />
            {eyebrow}
          </div>
        )}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
export function Section({
  title,
  href,
  label,
  children,
}: {
  title: string;
  href?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {href && (
          <Link href={href}>
            {label || "مشاهده همه"} <Icon name="arrow" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Icon name="compass" />
      <div>{children}</div>
    </div>
  );
}
export function Options({ values }: { values: string[] }) {
  return (
    <>
      {values.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </>
  );
}
