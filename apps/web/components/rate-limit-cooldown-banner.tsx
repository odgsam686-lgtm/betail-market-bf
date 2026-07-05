"use client";

import { useEffect, useMemo, useState } from "react";

type RateLimitCooldownBannerProps = {
  seconds: number;
  tone?: "error" | "muted";
};

function formatRemaining(seconds: number) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  if (minutes <= 0) {
    return `${remainingSeconds}s`;
  }

  return `${minutes} min ${remainingSeconds.toString().padStart(2, "0")} s`;
}

export function RateLimitCooldownBanner({
  seconds,
  tone = "error"
}: RateLimitCooldownBannerProps) {
  const [remaining, setRemaining] = useState(Math.max(0, Math.ceil(seconds)));

  useEffect(() => {
    setRemaining(Math.max(0, Math.ceil(seconds)));
  }, [seconds]);

  useEffect(() => {
    if (remaining <= 0) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setRemaining((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [remaining]);

  const styles = useMemo(() => {
    if (tone === "muted") {
      return "bg-[#F7F9F8] text-[#667085]";
    }

    return "bg-[#FDF2F2] text-[#B42318]";
  }, [tone]);

  return (
    <p className={`mt-4 rounded-full px-4 py-2 text-sm font-medium ${styles}`}>
      {remaining > 0
        ? `Trop de tentatives. Reessayez dans ${formatRemaining(remaining)}.`
        : "Vous pouvez reessayer maintenant."}
    </p>
  );
}
