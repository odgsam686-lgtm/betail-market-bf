import Link from "next/link";

import { BuyerPageHero } from "@/components/buyer-shared/buyer-page-hero";
import { BuyerSettingsSection } from "@/components/buyer-shared/buyer-settings-section";
import { BuyerToggleRow } from "@/components/buyer-shared/buyer-toggle-row";
import { getCurrentSession } from "@/lib/auth/session";
import { getBuyerTypeLabel } from "@/lib/orders/labels";
import { getBuyerOrders } from "@/lib/orders/store";

export default async function BuyerSettingsPage() {
  const session = await getCurrentSession();
  const orders = await getBuyerOrders();
  const latestOrder = orders[0] ?? null;
  const preferredBuyerType = latestOrder
    ? getBuyerTypeLabel(latestOrder.buyerType)
    : "Achat standard";
  const paymentMode =
    latestOrder?.paymentMode === "installment" ? "Paiement echelonne" : "Paiement complet";

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-10 pb-16 pt-6 lg:gap-12">
      <BuyerPageHero
        action={
          <Link
            className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
            href="/dashboard"
          >
            Retour au tableau de bord
          </Link>
        }
        description="Retrouvez vos informations acheteur et vos preferences sans vous perdre dans des reglages compliques."
        title="Parametres acheteur"
      />

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <div className="grid gap-6">
          <BuyerSettingsSection
            description="Informations utilisees pour reserver rapidement un animal."
            title="Profil acheteur"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                  Nom complet
                </p>
                <p className="mt-2 text-sm font-semibold text-[#101820]">
                  {session?.fullName ?? "Acheteur Zeta"}
                </p>
              </div>
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                  Telephone
                </p>
                <p className="mt-2 text-sm font-semibold text-[#101820]">
                  {session?.phone ?? "+226 -- -- -- --"}
                </p>
              </div>
            </div>
          </BuyerSettingsSection>

          <BuyerSettingsSection
            description="Ces reperes aident Zeta a preremplir vos prochaines reservations."
            title="Preferences d'achat"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                  Type d'achat prefere
                </p>
                <p className="mt-2 text-sm font-semibold text-[#101820]">{preferredBuyerType}</p>
              </div>
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                  Mode de paiement favori
                </p>
                <p className="mt-2 text-sm font-semibold text-[#101820]">{paymentMode}</p>
              </div>
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                  Zone principale
                </p>
                <p className="mt-2 text-sm font-semibold text-[#101820]">
                  {latestOrder?.location ?? "Ouagadougou"}
                </p>
              </div>
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0B5D35]">
                  Langue
                </p>
                <p className="mt-2 text-sm font-semibold text-[#101820]">Francais</p>
              </div>
            </div>
          </BuyerSettingsSection>

          <BuyerSettingsSection
            description="Reglages simples pour garder le bon niveau d'information."
            title="Notifications"
          >
            <div className="grid gap-4">
              <BuyerToggleRow
                helper="Recevoir les statuts de reservation et de validation"
                label="Suivi des commandes"
                value
              />
              <BuyerToggleRow
                helper="Etre prevenu des echeances et paiements recus"
                label="Rappels de paiement"
                value
              />
              <BuyerToggleRow
                helper="Etre informe des remises et confirmations finales"
                label="Suivi de livraison"
                value
              />
            </div>
          </BuyerSettingsSection>
        </div>

        <div className="grid gap-6">
          <BuyerSettingsSection
            description="Reperes de confiance pour vos commandes sur Zeta."
            title="Securite"
          >
            <div className="grid gap-4">
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-sm font-semibold text-[#101820]">Role du compte</p>
                <p className="mt-1 text-sm text-[#667085]">Acheteur</p>
              </div>
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-sm font-semibold text-[#101820]">Verification du numero</p>
                <p className="mt-1 text-sm text-[#667085]">
                  Utilise pour retrouver vos commandes et vos paiements.
                </p>
              </div>
              <div className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <p className="text-sm font-semibold text-[#101820]">Connexion</p>
                <p className="mt-1 text-sm text-[#667085]">
                  Votre session actuelle protege l'acces a vos commandes.
                </p>
              </div>
            </div>
          </BuyerSettingsSection>

          <section className="rounded-[24px] border border-[#E4E7EC] bg-[#063D25] p-6 text-white shadow-[0_18px_45px_rgba(16,24,32,0.08)]">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[#D0F2DD]">
              Lecture acheteur
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-[#E6F3EB]">
              <li>Le compte acheteur doit rester simple, lisible et rassurant.</li>
              <li>Les infos utiles servent surtout a reserver plus vite et suivre le paiement.</li>
              <li>Le coeur du produit reste la commande, pas une usine a reglages.</li>
            </ul>
          </section>
        </div>
      </section>
    </main>
  );
}
