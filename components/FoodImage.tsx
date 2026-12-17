"use client";

import Image from "next/image";
import { useState } from "react";
import { photoBySlug } from "@/lib/photos";
import type { Plate } from "@/lib/types";
import { donutSegments } from "./Charts";

interface Props {
  slug: string | null | undefined;
  alt: string;
  sizes: string;
  className?: string;
  preload?: boolean;
  plate?: Plate;
}

/**
 * A real food photo from public/food. If there's no matching photo, or the file
 * fails to load, it swaps to an illustrated plate, so the UI never shows a broken image.
 */
export function FoodImage({ slug, alt, sizes, className = "", preload, plate }: Props) {
  const photo = photoBySlug(slug);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!photo || failedSrc === photo.src) return <FallbackArt label={alt} plate={plate} className={className} />;

  return (
    <div className={`relative overflow-hidden bg-card ${className}`}>
      <Image
        src={photo.src}
        alt={alt}
        fill
        sizes={sizes}
        preload={preload}
        className="object-cover"
        onError={() => setFailedSrc(photo.src)}
      />
    </div>
  );
}

/** Illustrated plate used when no photo fits the dish. */
export function FallbackArt({ label, plate, className = "" }: { label: string; plate?: Plate; className?: string }) {
  const v = plate?.veg ?? 50, g = plate?.grain ?? 25, p = plate?.protein ?? 25;
  const C = 2 * Math.PI * 62;
  const colours = ["var(--leaf)", "var(--grain)", "var(--prot)"];
  const segs = donutSegments([v, g, p], C);
  return (
    <div className={`relative overflow-hidden bg-card ${className}`}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="img" aria-label={`Illustration of ${label}`}>
        <defs>
          <radialGradient id="fa-bg" cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="var(--bg)" />
            <stop offset="100%" stopColor="var(--card)" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill="url(#fa-bg)" />
        <circle cx="200" cy="150" r="104" fill="var(--bg)" stroke="var(--line)" strokeWidth="3" />
        <circle cx="200" cy="150" r="88" fill="none" stroke="var(--line)" strokeWidth="1.5" />
        {segs.map(({ len, off }, i) => (
          <circle key={colours[i]} r="62" cx="200" cy="150" fill="none" stroke={colours[i]} strokeWidth="34"
            strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 200 150)" />
        ))}
        <g fill="var(--leaf)" opacity="0.55">
          <path d="M60 230c20-30 50-38 70-30-12 26-44 40-70 30z" />
          <path d="M330 70c-24 6-38 26-36 46 22-4 38-24 36-46z" />
        </g>
        <path d="M300 236h50M318 222h32" stroke="var(--line)" strokeWidth="6" strokeLinecap="round" />
      </svg>
    </div>
  );
}
