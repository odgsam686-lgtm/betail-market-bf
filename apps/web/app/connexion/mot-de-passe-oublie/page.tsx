import Link from "next/link";

import { requestPasswordReset } from "@/app/connexion/actions";
import { RateLimitCooldownBanner } from "@/components/rate-limit-cooldown-banner";
import { ZetaLogoMark } from "@/components/zeta-logo-mark";

type ForgotPasswordPageProps = {
  searchParams: Promise<{
    error?: string;
    retry?: string;
    sent?: string;
  }>;
};

function getMessage(params: { error?: string; sent?: string }) {
  if (params.sent === "1") {
    return {
      tone: "success" as const,
      text: "Un lien de reinitialisation a ete envoye a votre email."
    };
  }

  switch (params.error) {
    case "missing":
      return {
        tone: "error" as const,
        text: "Renseignez votre email."
      };
    case "unavailable":
      return {
        tone: "error" as const,
        text: "Reinitialisation indisponible pour le moment."
      };
    default:
      return null;
  }
}

function parseRetrySeconds(retry?: string) {
  const parsed = Number.parseInt(retry ?? "", 10);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

export default async function ForgotPasswordPage({
  searchParams
}: ForgotPasswordPageProps) {
  const params = await searchParams;
  const message = getMessage(params);
  const retrySeconds = parseRetrySeconds(params.retry);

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
            Mot de passe oublie
          </h1>

          {params.error === "rate" ? (
            <RateLimitCooldownBanner seconds={retrySeconds} />
          ) : message ? (
            <p
              className={`mt-4 rounded-full px-4 py-2 text-sm font-medium ${
                message.tone === "success"
                  ? "bg-[#F4FBF6] text-[#0B5D35]"
                  : "bg-[#FDF2F2] text-[#B42318]"
              }`}
            >
              {message.text}
            </p>
          ) : null}
        </div>

        <form action={requestPasswordReset} className="mt-8 grid gap-4">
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

          <button
            className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B]"
            type="submit"
          >
            Envoyer le lien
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
