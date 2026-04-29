"use client";

import Image from "next/image";
import { useState } from "react";

type BrandLogoProps = {
  size?: "sm" | "md" | "lg";
  glow?: "none" | "bizpilot" | "founderpilot" | "admin";
  showWordmark?: boolean;
  className?: string;
};

const sizeMap = {
  sm: 32,
  md: 44,
  lg: 64,
} as const;

export function BrandLogo({
  size = "md",
  glow = "none",
  showWordmark = true,
  className = "",
}: BrandLogoProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const px = sizeMap[size];
  const glowClass = {
    none: "",
    bizpilot: "logo-glow-biz",
    founderpilot: "logo-glow-founder",
    admin: "logo-glow-admin",
  }[glow];

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div className={`logo-shell ${glowClass}`} style={{ width: px, height: px }}>
        {!imageFailed ? (
          <Image
            src="/branding/pilothub-logo.png"
            alt="PilotHub logo"
            width={px}
            height={px}
            className="h-full w-full rounded-xl object-contain"
            onError={() => setImageFailed(true)}
            priority
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-emerald-200">
            PH
          </div>
        )}
      </div>
      {showWordmark ? (
        <div>
          <p className="text-sm font-semibold leading-tight text-slate-100">PilotHub by ChatPilot</p>
          <p className="text-xs text-slate-400">Founder & CEO CKO</p>
        </div>
      ) : null}
    </div>
  );
}
