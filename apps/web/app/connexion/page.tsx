import Link from "next/link";
import { redirect } from "next/navigation";

import { continueWithGoogle, signIn } from "@/app/connexion/actions";
import { RateLimitCooldownBanner } from "@/components/rate-limit-cooldown-banner";
import { ZetaLogoMark } from "@/components/zeta-logo-mark";
import { getCurrentSession } from "@/lib/auth/session";

type SignInPageProps = {
  searchParams: Promise<{
    disabled?: string;
    error?: string;
    loggedOut?: string;
    retry?: string;
    revoked?: string;
  }>;
};

function getStatusMessage(params: {
  disabled?: string;
  error?: string;
  loggedOut?: string;
  revoked?: string;
}) {
  if (params.error === "missing") {
    return "Renseignez votre email et votre mot de passe.";
  }

  if (params.error === "invalid") {
    return "Email ou mot de passe incorrect.";
  }

  if (params.error === "confirm") {
    return "Confirmez votre email ou utilisez Mot de passe oublie pour recuperer ce compte.";
  }

  if (params.error === "phone") {
    return "Le numero de telephone lie a ce compte est en conflit. Reessayez avec un autre numero ou contactez-nous.";
  }

  if (params.error === "unavailable") {
    return "Connexion indisponible pour le moment.";
  }

  if (params.disabled === "1") {
    return "Ce compte est actuellement indisponible.";
  }

  if (params.revoked === "1") {
    return "Reconnectez-vous pour continuer.";
  }

  if (params.loggedOut === "1") {
    return "Vous etes deconnecte.";
  }

  return null;
}

function parseRetrySeconds(retry?: string) {
  const parsed = Number.parseInt(retry ?? "", 10);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const session = await getCurrentSession();

  if (session) {
    redirect("/dashboard");
  }

  const statusMessage = getStatusMessage(params);
  const retrySeconds = parseRetrySeconds(params.retry);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-[440px] rounded-[32px] border border-[#E4E7EC] bg-white px-6 py-8 shadow-[0_32px_80px_rgba(16,24,32,0.10)] sm:px-8">
        <div className="flex flex-col items-center text-center">
          <Link className="inline-flex items-center gap-3 text-decoration-none" href="/">
            <span className="grid h-14 w-14 place-items-center rounded-[18px] border border-[#D0D5DD] bg-white text-[#0B5D35] shadow-[0_16px_36px_rgba(16,24,32,0.08)]">
              <ZetaLogoMark className="h-8 w-8" />
            </span>
            <span className="text-left">
              <strong className="block text-lg font-semibold text-[#101820]">
                Zeta Betail
              </strong>
            </span>
          </Link>

          <h1 className="mt-8 text-[2rem] font-semibold tracking-[-0.05em] text-[#101820] sm:text-[2.2rem]">
            Connexion
          </h1>

          {params.error === "rate" ? (
            <RateLimitCooldownBanner seconds={retrySeconds} />
          ) : statusMessage ? (
            <p className="mt-4 rounded-full bg-[#F7F9F8] px-4 py-2 text-sm font-medium text-[#667085]">
              {statusMessage}
            </p>
          ) : null}
        </div>

        <div className="mt-8 grid gap-4">
          <form action={continueWithGoogle}>
            <button
              className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3.5 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
              type="submit"
            >
              Connexion Google
            </button>
          </form>

          <div className="flex items-center gap-3 text-sm text-[#98A2B3]">
            <span className="h-px flex-1 bg-[#EAECF0]" />
            <span>ou</span>
            <span className="h-px flex-1 bg-[#EAECF0]" />
          </div>

          <form action={signIn} className="grid gap-4">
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
                autoComplete="current-password"
                className="h-14 rounded-[18px] border border-[#D0D5DD] bg-white px-4 text-base text-[#101820] outline-none transition placeholder:text-[#98A2B3] focus:border-[#0B5D35] focus:ring-4 focus:ring-[#E7F3EC]"
                name="password"
                placeholder="Mot de passe"
                type="password"
              />
            </label>

            <button
              className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B]"
              type="submit"
            >
              Se connecter
            </button>
          </form>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 text-sm font-semibold">
          <Link
            className="text-[#667085] transition hover:text-[#0B5D35]"
            href="/connexion/mot-de-passe-oublie"
          >
            Mot de passe oublie
          </Link>
          <Link
            className="text-[#0B5D35] transition hover:text-[#084A2B]"
            href="/connexion/creer-compte"
          >
            Creer un compte
          </Link>
        </div>
      </section>
    </main>
  );
}
