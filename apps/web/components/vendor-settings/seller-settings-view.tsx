"use client";

import Link from "next/link";
import { useState } from "react";

import {
  deactivateSellerProfileAction,
  requestSellerAccountDeletionAction,
  saveSellerNotificationSettingsAction,
  signOutAllDevicesAction,
  verifySellerPhoneAction
} from "@/app/vendeur/parametres/actions";
import { SellerAvatar } from "@/components/seller-avatar";
import { SellerFeedbackBanner } from "@/components/vendor-shared/seller-feedback-banner";
import { SellerPageHero } from "@/components/vendor-shared/seller-page-hero";
import { DangerZoneCard } from "@/components/vendor-settings/danger-zone-card";
import { FarmInfoCard } from "@/components/vendor-settings/farm-info-card";
import { NotificationToggle } from "@/components/vendor-settings/notification-toggle";
import { PaymentMethodCard } from "@/components/vendor-settings/payment-method-card";
import { ProfileSettingsCard } from "@/components/vendor-settings/profile-settings-card";
import { SecuritySettingsCard } from "@/components/vendor-settings/security-settings-card";
import { SettingsSection } from "@/components/vendor-settings/settings-section";
import type { SellerNotificationSettings } from "@/lib/types";

type SellerSettingsSectionId =
  | "profile"
  | "farm"
  | "payment-methods"
  | "security"
  | "notifications"
  | "danger-zone";

type SellerSettingsViewProps = {
  sellerName: string;
  avatarUrl: string | null;
  phone: string;
  city: string;
  verificationLabel: string;
  phoneVerified: boolean;
  farmLocation: string;
  farmDescription: string;
  livestockTypes: string[];
  pendingDeletionRequest: boolean;
  paymentMethods: {
    orangeMoney: string | null;
    moovMoney: string | null;
    bankAccount: string | null;
  };
  notificationSettings: SellerNotificationSettings;
  preferences: {
    language: string;
    currency: string;
    primaryZone: string;
  };
  activeSection: SellerSettingsSectionId | null;
  feedback?: {
    tone: "success" | "error";
    title: string;
    message: string;
  } | null;
};

const sectionButtonClassName =
  "inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]";

const settingsCards: Array<{
  id: SellerSettingsSectionId;
  title: string;
  description: string;
}> = [
  {
    id: "profile",
    title: "Profil vendeur",
    description: "Nom, telephone, ville et photo."
  },
  {
    id: "farm",
    title: "Ma ferme",
    description: "Nom de la ferme, localisation et types d'elevage."
  },
  {
    id: "payment-methods",
    title: "Moyens de paiement",
    description: "Orange Money, Moov Money, compte bancaire."
  },
  {
    id: "security",
    title: "Securite du compte",
    description: "Mot de passe, verification du numero et sessions."
  },
  {
    id: "notifications",
    title: "Notifications",
    description: "Commandes, paiements, livraisons et messages."
  },
  {
    id: "danger-zone",
    title: "Zone danger",
    description: "Desactivation du profil ou suppression du compte."
  }
];

function SettingsEntryCard({
  id,
  title,
  description
}: {
  id: SellerSettingsSectionId;
  title: string;
  description: string;
}) {
  return (
    <article className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)] sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold tracking-[-0.03em] text-[#101820]">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-[#667085]">{description}</p>
        </div>

        <Link className={sectionButtonClassName} href={`/vendeur/parametres?section=${id}`}>
          Gerer
        </Link>
      </div>
    </article>
  );
}

function SectionBackLink() {
  return (
    <Link className={sectionButtonClassName} href="/vendeur/parametres">
      Retour aux parametres
    </Link>
  );
}

export function SellerSettingsView({
  sellerName,
  avatarUrl,
  phone,
  city,
  verificationLabel,
  phoneVerified,
  farmLocation,
  farmDescription,
  livestockTypes,
  pendingDeletionRequest,
  paymentMethods,
  notificationSettings,
  preferences,
  activeSection,
  feedback
}: SellerSettingsViewProps) {
  const [notificationDraft, setNotificationDraft] = useState(notificationSettings);

  function renderDetailedSection() {
    switch (activeSection) {
      case "profile":
        return (
          <SettingsSection
            action={<SectionBackLink />}
            description="Nom, telephone, ville et photo de profil."
            title="Profil vendeur"
          >
            <ProfileSettingsCard
              avatarUrl={avatarUrl}
              city={city}
              phone={phone}
              sellerName={sellerName}
              verificationLabel={verificationLabel}
            />
          </SettingsSection>
        );
      case "farm":
        return (
          <SettingsSection
            action={<SectionBackLink />}
            description="Nom de la ferme, localisation et types d'elevage."
            title="Ma ferme"
          >
            <FarmInfoCard
              defaultDescription={farmDescription}
              defaultFarmName={sellerName}
              defaultLivestockTypes={livestockTypes}
              defaultLocation={farmLocation}
            />
          </SettingsSection>
        );
      case "payment-methods":
        return (
          <SettingsSection
            action={<SectionBackLink />}
            description="Canaux utilises pour recevoir vos fonds et vos retraits."
            title="Moyens de paiement"
          >
            <PaymentMethodCard
              bankAccount={paymentMethods.bankAccount}
              moovMoney={paymentMethods.moovMoney}
              orangeMoney={paymentMethods.orangeMoney}
            />
          </SettingsSection>
        );
      case "security":
        return (
          <SettingsSection
            action={<SectionBackLink />}
            description="Protegez votre compte et gardez vos informations fixes sous la main."
            title="Securite du compte"
          >
            <div className="grid gap-5">
              <SecuritySettingsCard
                isPhoneVerified={phoneVerified}
                onSignOutEverywhere={signOutAllDevicesAction}
                onVerifyPhone={verifySellerPhoneAction}
              />

              <div className="grid gap-3 rounded-[20px] border border-[#E4E7EC] bg-[#FCFDFC] p-4 sm:grid-cols-3">
                <div className="rounded-[16px] bg-white px-4 py-3.5">
                  <p className="text-sm text-[#667085]">Langue</p>
                  <p className="mt-1 text-sm font-semibold text-[#101820]">
                    {preferences.language}
                  </p>
                </div>
                <div className="rounded-[16px] bg-white px-4 py-3.5">
                  <p className="text-sm text-[#667085]">Devise</p>
                  <p className="mt-1 text-sm font-semibold text-[#101820]">
                    {preferences.currency}
                  </p>
                </div>
                <div className="rounded-[16px] bg-white px-4 py-3.5">
                  <p className="text-sm text-[#667085]">Zone principale</p>
                  <p className="mt-1 text-sm font-semibold text-[#101820]">
                    {preferences.primaryZone}
                  </p>
                </div>
              </div>
            </div>
          </SettingsSection>
        );
      case "notifications":
        return (
          <SettingsSection
            action={<SectionBackLink />}
            description="Activez seulement les alertes utiles pour votre suivi quotidien."
            title="Notifications"
          >
            <form action={saveSellerNotificationSettingsAction} className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <NotificationToggle
                  description="Soyez alerte des qu'une reservation arrive."
                  enabled={notificationDraft.orders}
                  label="Nouvelles commandes"
                  name="notifications_orders"
                  onChange={(value) =>
                    setNotificationDraft((current) => ({ ...current, orders: value }))
                  }
                />
                <NotificationToggle
                  description="Recevez un rappel apres chaque encaissement."
                  enabled={notificationDraft.payments}
                  label="Paiements recus"
                  name="notifications_payments"
                  onChange={(value) =>
                    setNotificationDraft((current) => ({ ...current, payments: value }))
                  }
                />
                <NotificationToggle
                  description="Suivez les livraisons a organiser ou confirmer."
                  enabled={notificationDraft.deliveries}
                  label="Livraisons prevues"
                  name="notifications_deliveries"
                  onChange={(value) =>
                    setNotificationDraft((current) => ({ ...current, deliveries: value }))
                  }
                />
                <NotificationToggle
                  description="Activez les echanges directs avec vos clients."
                  enabled={notificationDraft.messages}
                  label="Messages clients"
                  name="notifications_messages"
                  onChange={(value) =>
                    setNotificationDraft((current) => ({ ...current, messages: value }))
                  }
                />
              </div>

              <div className="flex justify-end">
                <button
                  className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
                  type="submit"
                >
                  Enregistrer les preferences
                </button>
              </div>
            </form>
          </SettingsSection>
        );
      case "danger-zone":
        return (
          <SettingsSection
            action={<SectionBackLink />}
            description="Actions sensibles a utiliser uniquement si necessaire."
            title="Zone danger"
          >
            <DangerZoneCard
              hasPendingDeletionRequest={pendingDeletionRequest}
              onDeactivateProfile={deactivateSellerProfileAction}
              onDeleteAccount={requestSellerAccountDeletionAction}
            />
          </SettingsSection>
        );
      default:
        return null;
    }
  }

  return (
    <main className="mx-auto flex w-[min(1240px,calc(100%-32px))] flex-col gap-8 pb-14 pt-6 lg:gap-10">
      <SellerPageHero
        description="Gerez votre profil, vos paiements et vos preferences."
        title="Parametres"
      >
        <div className="grid gap-4">
          {feedback ? (
            <SellerFeedbackBanner
              message={feedback.message}
              title={feedback.title}
              tone={feedback.tone}
            />
          ) : null}

          <div className="rounded-[22px] border border-[#E4E7EC] bg-white p-4 shadow-[0_14px_34px_rgba(16,24,32,0.04)] sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <SellerAvatar name={sellerName} size="md" src={avatarUrl} />
              <div className="min-w-0 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0B5D35]">
                  Resume du compte vendeur
                </p>
                <h2 className="truncate text-xl font-semibold tracking-[-0.04em] text-[#101820]">
                  {sellerName}
                </h2>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex rounded-full bg-[#F7F9F8] px-3 py-1 text-xs font-semibold text-[#475467]">
                    {phone}
                  </span>
                  <span className="inline-flex rounded-full bg-[#F7F9F8] px-3 py-1 text-xs font-semibold text-[#475467]">
                    {city}
                  </span>
                  <span className="inline-flex rounded-full bg-[#EAF7EF] px-3 py-1 text-xs font-semibold text-[#0B5D35]">
                    {verificationLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SellerPageHero>

      {activeSection ? (
        <div className="grid gap-6">{renderDetailedSection()}</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {settingsCards.map((card) => (
            <SettingsEntryCard
              description={card.description}
              id={card.id}
              key={card.id}
              title={card.title}
            />
          ))}
        </div>
      )}
    </main>
  );
}
