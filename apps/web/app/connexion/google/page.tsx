"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ZetaLogoMark } from "@/components/zeta-logo-mark";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function GoogleSignInPage() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function startGoogleSignIn() {
      const supabase = getSupabaseBrowserClient();

      if (!supabase) {
        if (!cancelled) {
          setError("Connexion Google indisponible pour le moment.");
        }
        return;
      }

      const redirectTo = `${window.location.origin}/connexion/google/callback`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo
        }
      });

      if (oauthError && !cancelled) {
        setError("Impossible de lancer la connexion Google.");
      }
    }

    void startGoogleSignIn();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-[420px] rounded-[32px] border border-[#E4E7EC] bg-white px-6 py-8 text-center shadow-[0_32px_80px_rgba(16,24,32,0.10)] sm:px-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] border border-[#D0D5DD] bg-white text-[#0B5D35] shadow-[0_16px_36px_rgba(16,24,32,0.08)]">
          <ZetaLogoMark className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820]">
          Connexion Google
        </h1>
        <p className="mt-3 text-sm text-[#667085]">
          Redirection en cours...
        </p>

        {error ? (
          <p className="mt-4 rounded-full bg-[#FDF2F2] px-4 py-2 text-sm font-medium text-[#B42318]">
            {error}
          </p>
        ) : null}

        <Link
          className="mt-8 inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B]"
          href="/connexion"
        >
          Retour
        </Link>
      </section>
    </main>
  );
}
