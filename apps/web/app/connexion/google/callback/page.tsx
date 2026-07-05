"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { ZetaLogoMark } from "@/components/zeta-logo-mark";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function finalizeGoogleSignIn() {
      const supabase = getSupabaseBrowserClient();

      if (!supabase) {
        if (!cancelled) {
          setError("Connexion Google indisponible.");
        }
        return;
      }

      const { data: userData, error: userError } = await supabase.auth.getUser();
      const user = userData.user;

      if (userError || !user?.email) {
        if (!cancelled) {
          setError("Impossible de recuperer le compte Google.");
        }
        return;
      }

      const response = await fetch("/api/auth/finalize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: user.email,
          fullName:
            user.user_metadata.full_name ??
            user.user_metadata.name ??
            user.email.split("@")[0],
          phone: user.phone ?? user.user_metadata.phone ?? null
        })
      });

      if (!response.ok) {
        if (!cancelled) {
          setError("Impossible d'ouvrir votre compte Zeta.");
        }
        return;
      }

      const payload = (await response.json()) as { redirectTo?: string };
      router.replace(payload.redirectTo ?? "/dashboard");
    }

    void finalizeGoogleSignIn();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-[420px] rounded-[32px] border border-[#E4E7EC] bg-white px-6 py-8 text-center shadow-[0_32px_80px_rgba(16,24,32,0.10)] sm:px-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] border border-[#D0D5DD] bg-white text-[#0B5D35] shadow-[0_16px_36px_rgba(16,24,32,0.08)]">
          <ZetaLogoMark className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820]">
          Connexion en cours
        </h1>
        <p className="mt-3 text-sm text-[#667085]">
          Nous ouvrons votre compte...
        </p>

        {error ? (
          <p className="mt-4 rounded-full bg-[#FDF2F2] px-4 py-2 text-sm font-medium text-[#B42318]">
            {error}
          </p>
        ) : null}
      </section>
    </main>
  );
}
