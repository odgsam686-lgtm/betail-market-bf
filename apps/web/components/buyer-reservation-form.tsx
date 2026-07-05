"use client";

import { useMemo, useState } from "react";

import { createReservation } from "@/app/commande/actions";
import { formatCurrency } from "@/lib/format";
import { MIN_PRODUCT_INSTALLMENTS } from "@/lib/products/metadata";

type BuyerReservationFormProps = {
  defaultName: string;
  defaultContact: string;
  depositAmount: number;
  maxInstallments: number;
  paymentEligible: boolean;
  price: number;
  productSlug: string;
};

function splitAmountAcrossInstallments(totalAmount: number, installmentCount: number) {
  const safeCount = Math.max(1, installmentCount);
  const baseAmount = Math.floor(totalAmount / safeCount);
  const remainder = totalAmount - baseAmount * safeCount;

  return Array.from({ length: safeCount }, (_, index) =>
    index === safeCount - 1 ? baseAmount + remainder : baseAmount
  );
}

function buildDefaultInstallmentDates(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 7 * (index + 1));
    return nextDate.toISOString().slice(0, 10);
  });
}

function formatInstallmentTitle(index: number, totalCount: number) {
  if (totalCount === 1) {
    return "Solde";
  }

  if (index === totalCount - 1) {
    return "Solde final";
  }

  return `Echeance ${index + 1}`;
}

function formatDatePreview(value: string) {
  if (!value) {
    return "Date a choisir";
  }

  const parsed = new Date(`${value}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return "Date a choisir";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(parsed);
}

export function BuyerReservationForm({
  defaultName,
  defaultContact,
  depositAmount,
  maxInstallments,
  paymentEligible,
  price,
  productSlug
}: BuyerReservationFormProps) {
  const [paymentMode, setPaymentMode] = useState<"installment" | "full">(
    paymentEligible ? "installment" : "full"
  );
  const [installmentCount, setInstallmentCount] = useState(
    Math.min(Math.max(maxInstallments, MIN_PRODUCT_INSTALLMENTS), 2)
  );
  const [eventDate, setEventDate] = useState("");
  const [installmentDates, setInstallmentDates] = useState<string[]>(
    buildDefaultInstallmentDates(
      Math.min(Math.max(maxInstallments, MIN_PRODUCT_INSTALLMENTS), 2)
    )
  );

  const remainingAmount = Math.max(price - depositAmount, 0);
  const installmentAmounts = useMemo(
    () => splitAmountAcrossInstallments(remainingAmount, installmentCount),
    [installmentCount, remainingAmount]
  );
  const installmentValidationError = useMemo(() => {
    if (!paymentEligible || paymentMode !== "installment") {
      return null;
    }

    if (installmentDates.some((date) => !date)) {
      return "Choisissez une date pour chaque tranche.";
    }

    const today = new Date().toISOString().slice(0, 10);

    if (installmentDates.some((date) => date < today)) {
      return "Chaque date de tranche doit etre a partir d'aujourd'hui.";
    }

    if (new Set(installmentDates).size !== installmentDates.length) {
      return "Chaque tranche doit avoir une date differente.";
    }

    const sortedDates = [...installmentDates].sort((left, right) => left.localeCompare(right));

    if (sortedDates.some((date, index) => date !== installmentDates[index])) {
      return "Rangez les dates des tranches de la plus proche a la plus lointaine.";
    }

    if (eventDate) {
      const lastInstallmentDate = installmentDates[installmentDates.length - 1];

      if (lastInstallmentDate && lastInstallmentDate > eventDate) {
        return "La derniere tranche ne doit pas depasser la date souhaitee.";
      }
    }

    return null;
  }, [eventDate, installmentDates, paymentEligible, paymentMode]);
  const canSubmit = !installmentValidationError;

  function handleInstallmentCountChange(nextCount: number) {
    setInstallmentCount(nextCount);
    setInstallmentDates((currentDates) => {
      if (currentDates.length === nextCount) {
        return currentDates;
      }

      if (currentDates.length > nextCount) {
        return currentDates.slice(0, nextCount);
      }

      const generatedDates = buildDefaultInstallmentDates(nextCount);
      return Array.from({ length: nextCount }, (_, index) => currentDates[index] ?? generatedDates[index]);
    });
  }

  function handleInstallmentDateChange(index: number, value: string) {
    setInstallmentDates((currentDates) =>
      currentDates.map((date, currentIndex) => (currentIndex === index ? value : date))
    );
  }

  return (
    <form action={createReservation} className="grid gap-4">
      <input name="productSlug" type="hidden" value={productSlug} />

      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-[#344054]">
          <span>Nom du client</span>
          <input
            className="rounded-[16px] border border-[#D0D5DD] bg-[#F9FAFB] px-4 py-3 text-sm text-[#101820] outline-none"
            defaultValue={defaultName}
            disabled
            placeholder="Nom du client"
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-[#344054]">
          <span>Contact du compte</span>
          <input
            className="rounded-[16px] border border-[#D0D5DD] bg-[#F9FAFB] px-4 py-3 text-sm text-[#101820] outline-none"
            defaultValue={defaultContact}
            disabled
            placeholder="Email ou telephone"
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-[#344054]">
          <span>Type d'achat</span>
          <select
            className="rounded-[16px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
            defaultValue="ceremonie"
            name="buyerType"
          >
            <option value="ceremonie">Achat standard</option>
            <option value="professionnel">Achat professionnel</option>
          </select>
        </label>

        <label className="grid gap-2 text-sm font-medium text-[#344054]">
          <span>Date souhaitee</span>
          <input
            className="rounded-[16px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
            name="eventDate"
            onChange={(event) => setEventDate(event.target.value)}
            type="date"
            value={eventDate}
          />
        </label>
      </div>

      <label className="grid gap-2 text-sm font-medium text-[#344054]">
        <span>Mode de paiement</span>
        <select
          className="rounded-[16px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
          name="paymentMode"
          onChange={(event) => setPaymentMode(event.target.value as "installment" | "full")}
          value={paymentMode}
        >
          {paymentEligible ? <option value="installment">Paiement echelonne</option> : null}
          <option value="full">Paiement complet</option>
        </select>
      </label>

      {paymentEligible && paymentMode === "installment" ? (
        <section className="grid gap-4 rounded-[18px] border border-[#D8E9DD] bg-[#F7FBF8] p-4">
          <input name="installmentCount" type="hidden" value={String(installmentCount)} />

          <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:items-start">
            <div className="grid gap-3">
              <div>
                <p className="text-sm font-semibold text-[#101820]">
                  Nombre de tranches apres acompte
                </p>
                <p className="mt-1 text-sm text-[#667085]">
                  Jusqu'a {maxInstallments} tranche{maxInstallments > 1 ? "s" : ""}, avec vos dates.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {Array.from(
                  {
                    length: Math.max(maxInstallments - MIN_PRODUCT_INSTALLMENTS + 1, 1)
                  },
                  (_, index) => index + MIN_PRODUCT_INSTALLMENTS
                ).map(
                  (count) => (
                    <button
                      className={`inline-flex min-w-11 items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold transition ${
                        installmentCount === count
                          ? "border-[#0B5D35] bg-[#0B5D35] text-white"
                          : "border-[#D0D5DD] bg-white text-[#101820] hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                      }`}
                      key={`installment-count-${count}`}
                      onClick={() => handleInstallmentCountChange(count)}
                      type="button"
                    >
                      {count}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="rounded-[16px] bg-white px-4 py-3 text-sm text-[#475467]">
              <p className="font-semibold text-[#101820]">
                Acompte minimum : {formatCurrency(depositAmount)}
              </p>
              <p className="mt-1">
                Le reste ({formatCurrency(remainingAmount)}) sera reparti automatiquement entre les{" "}
                {installmentCount} tranche{installmentCount > 1 ? "s" : ""} choisie
                {installmentCount > 1 ? "s" : ""}.
              </p>
            </div>
          </div>

          <div className="grid gap-3 rounded-[16px] border border-[#E4E7EC] bg-white p-4">
            <p className="text-sm font-semibold text-[#101820]">Lecture rapide de l'echeancier</p>
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-4 rounded-[14px] bg-[#F7F9F8] px-3 py-2 text-sm">
                <span className="font-medium text-[#344054]">Acompte</span>
                <span className="font-semibold text-[#101820]">
                  {formatCurrency(depositAmount)} - Reservation
                </span>
              </div>

              {installmentAmounts.map((amount, index) => (
                <div
                  className="flex items-center justify-between gap-4 rounded-[14px] bg-[#F7F9F8] px-3 py-2 text-sm"
                  key={`preview-${index}`}
                >
                  <span className="font-medium text-[#344054]">
                    {formatInstallmentTitle(index, installmentAmounts.length)}
                  </span>
                  <span className="text-right font-semibold text-[#101820]">
                    {formatCurrency(amount)} - {formatDatePreview(installmentDates[index] ?? "")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3">
            {installmentAmounts.map((amount, index) => (
              <div
                className="grid gap-3 rounded-[16px] border border-[#E4E7EC] bg-white p-4 md:grid-cols-[minmax(0,1fr)_220px]"
                key={`installment-${index}`}
              >
                <div>
                  <p className="text-sm font-semibold text-[#101820]">
                    {formatInstallmentTitle(index, installmentAmounts.length)}
                  </p>
                  <p className="mt-1 text-sm text-[#667085]">
                    Montant prevu : {formatCurrency(amount)}
                  </p>
                </div>

                <label className="grid gap-2 text-sm font-medium text-[#344054]">
                  <span>Date de paiement</span>
                  <input
                    className="rounded-[14px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                    min={new Date().toISOString().slice(0, 10)}
                    name="installmentDates"
                    onChange={(event) => handleInstallmentDateChange(index, event.target.value)}
                    required
                    type="date"
                    value={installmentDates[index] ?? ""}
                  />
                </label>
              </div>
            ))}
          </div>

          {installmentValidationError ? (
            <div className="rounded-[16px] border border-[#F7D7D9] bg-[#FFF5F4] px-4 py-3 text-sm text-[#B42318]">
              {installmentValidationError}
            </div>
          ) : (
            <div className="rounded-[16px] border border-[#CFE3D5] bg-white px-4 py-3 text-sm text-[#475467]">
              Echeancier souple : Zeta garde l'acompte fixe et vous laisse choisir les dates des tranches.
            </div>
          )}
        </section>
      ) : null}

      <label className="grid gap-2 text-sm font-medium text-[#344054]">
        <span>
          Note de commande <span className="font-normal text-[#98A2B3]">(optionnel)</span>
        </span>
        <textarea
          className="min-h-[108px] rounded-[16px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
          name="notes"
          placeholder="Exemple : heure de retrait, precision de livraison, autre detail utile."
        ></textarea>
      </label>

      <button
        className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:bg-[#084A2B] disabled:cursor-not-allowed disabled:bg-[#D0D5DD] disabled:text-[#475467] disabled:shadow-none"
        disabled={!canSubmit}
        type="submit"
      >
        Continuer vers le paiement
      </button>
    </form>
  );
}
