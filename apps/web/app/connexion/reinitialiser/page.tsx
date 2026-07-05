"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { ZetaLogoMark } from "@/components/zeta-logo-mark";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!password || !confirmPassword) {
      setError("Renseignez les deux champs.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    const supabase = getSupabaseBrowserClient();

    if (!supabase) {
      setError("Reinitialisation indisponible pour le moment.");
      return;
    }

    setIsSubmitting(true);

    const { error: updateError } = await supabase.auth.updateUser({
      password
    });

    setIsSubmitting(false);

    if (updateError) {
      setError("Le lien n'est plus valide ou la session a expire.");
      return;
    }

    setMessage("Votre mot de passe a ete mis a jour.");
    window.setTimeout(() => router.push("/connexion"), 1200);
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-[440px] rounded-[32px] border border-[#E4E7EC] bg-white px-6 py-8 shadow-[0_32px_80px_rgba(16,24,32,0.10)] sm:px-8">
        <div className="flex flex-col items-center text-center">
          <Link className="inline-flex items-center gap-3 text-decoration-none" href="/">
            <span className="grid h-14 w-14 place-items-center rounded-[18px] border border-[#D0D5DD] bg-white text-[#0B5D35] shadow-[0_16px_36px_rgba(16,24,32,0.08)]">
              <ZetaLogoMark className="h-8 w-8" />
            </span>
            <strong className="text-lg font-semibold text-[#101820]">Zeta Betail</strong>
          </Link>

          <h1 className="mt-8 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820] sm:text-[2.2rem]">
            Nouveau mot de passe
          </h1>

          {error ? (
            <p className="mt-4 rounded-full bg-[#FDF2F2] px-4 py-2 text-sm font-medium text-[#B42318]">
              {error}
            </p>
          ) : null}

          {message ? (
            <p className="mt-4 rounded-full bg-[#F4FBF6] px-4 py-2 text-sm font-medium text-[#0B5D35]">
              {message}
            </p>
          ) : null}
        </div>

        <form className="mt-8 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-[#101820]">Mot de passe</span>
            <input
              autoComplete="new-password"
              className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Nouveau mot de passe"
              type="password"
              value={password}
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-[#101820]">Confirmer</span>
            <input
              autoComplete="new-password"
              className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirmer le mot de passe"
              type="password"
              value={confirmPassword}
            />
          </label>

          <button
            className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B] disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Mise a jour..." : "Enregistrer"}
          </button>
        </form>
      </section>
    </main>
  );
}
