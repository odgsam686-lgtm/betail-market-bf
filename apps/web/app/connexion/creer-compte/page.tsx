import Link from "next/link";

import { createAccount } from "@/app/connexion/actions";
import { RateLimitCooldownBanner } from "@/components/rate-limit-cooldown-banner";
import { ZetaLogoMark } from "@/components/zeta-logo-mark";

type CreateAccountPageProps = {
  searchParams: Promise<{
    error?: string;
    retry?: string;
  }>;
};

function getErrorMessage(error?: string) {
  switch (error) {
    case "missing":
      return "Remplissez tous les champs.";
    case "match":
      return "Les mots de passe ne correspondent pas.";
    case "exists":
      return "Ce compte existe deja.";
    case "phone":
      return "Ce numero est deja utilise par un autre compte.";
    case "exists_reset":
      return "Ce compte existe deja. Utilisez Mot de passe oublie ou connectez-vous avec le bon mot de passe.";
    case "email_disabled":
      return "L'inscription email/mot de passe n'est pas active dans Supabase.";
    case "weak_password":
      return "Le mot de passe est trop faible.";
    case "auth_blocked":
      return "Supabase refuse actuellement la creation de compte email.";
    case "unavailable":
      return "Creation indisponible pour le moment.";
    default:
      return null;
  }
}

function parseRetrySeconds(retry?: string) {
  const parsed = Number.parseInt(retry ?? "", 10);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

export default async function CreateAccountPage({
  searchParams
}: CreateAccountPageProps) {
  const params = await searchParams;
  const errorMessage = getErrorMessage(params.error);
  const retrySeconds = parseRetrySeconds(params.retry);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-[480px] rounded-[32px] border border-[#E4E7EC] bg-white px-6 py-8 shadow-[0_32px_80px_rgba(16,24,32,0.10)] sm:px-8">
        <div className="flex flex-col items-center text-center">
          <Link className="inline-flex items-center gap-3 text-decoration-none" href="/">
            <span className="grid h-14 w-14 place-items-center rounded-[18px] border border-[#D0D5DD] bg-white text-[#0B5D35] shadow-[0_16px_36px_rgba(16,24,32,0.08)]">
              <ZetaLogoMark className="h-8 w-8" />
            </span>
            <strong className="text-lg font-semibold text-[#101820]">Zeta Betail</strong>
          </Link>

          <h1 className="mt-8 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820] sm:text-[2.2rem]">
            Creer un compte
          </h1>

          {params.error === "rate" ? (
            <RateLimitCooldownBanner seconds={retrySeconds} />
          ) : errorMessage ? (
            <p className="mt-4 rounded-full bg-[#FDF2F2] px-4 py-2 text-sm font-medium text-[#B42318]">
              {errorMessage}
            </p>
          ) : null}
        </div>

        <form action={createAccount} className="mt-8 grid gap-4">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-[#101820]">Nom complet</span>
            <input
              className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
              name="fullName"
              placeholder="Votre nom"
              type="text"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-[#101820]">Telephone</span>
            <input
              className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
              name="phone"
              placeholder="+226 70 00 00 00"
              type="tel"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-[#101820]">Email</span>
            <input
              autoComplete="email"
              className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
              name="email"
              placeholder="vous@exemple.com"
              type="email"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-[#101820]">Mot de passe</span>
            <input
              autoComplete="new-password"
              className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
              name="password"
              placeholder="Mot de passe"
              type="password"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm font-semibold text-[#101820]">Confirmer le mot de passe</span>
            <input
              autoComplete="new-password"
              className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
              name="confirmPassword"
              placeholder="Confirmer le mot de passe"
              type="password"
            />
          </label>

          <button
            className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B]"
            type="submit"
          >
            Creer mon compte
          </button>
        </form>

        <div className="mt-6 text-center text-sm font-semibold">
          <Link className="text-[#0B5D35] transition hover:text-[#084A2B]" href="/connexion">
            Retour a la connexion
          </Link>
        </div>
      </section>
    </main>
  );
}
