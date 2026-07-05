"use client";

import { useState } from "react";

import { saveSellerPaymentMethodsAction } from "@/app/vendeur/parametres/actions";

type PaymentMethodCardProps = {
  orangeMoney: string | null;
  moovMoney?: string | null;
  bankAccount?: string | null;
};

function PaymentRow({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[16px] bg-[#F7F9F8] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-[#101820]">{label}</p>
        <p className="mt-1 text-sm text-[#667085]">{value}</p>
      </div>
      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>
        {value === "non ajoute" ? "A configurer" : "Actif"}
      </span>
    </div>
  );
}

export function PaymentMethodCard({
  orangeMoney,
  moovMoney,
  bankAccount
}: PaymentMethodCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const configuredMethodsCount = [orangeMoney, moovMoney, bankAccount].filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="rounded-[18px] border border-[#E4E7EC] bg-[#FCFDFC] px-4 py-4">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0B5D35]">
          Resume rapide
        </p>
        <p className="mt-2 text-lg font-semibold tracking-[-0.03em] text-[#101820]">
          {configuredMethodsCount} moyen{configuredMethodsCount > 1 ? "s" : ""} configure
          {configuredMethodsCount > 1 ? "s" : ""}
        </p>
        <p className="mt-1 text-sm text-[#667085]">
          Orange Money, Moov Money ou compte bancaire pour vos retraits.
        </p>
      </div>

      <PaymentRow
        label="Orange Money"
        tone="bg-[#EAF7EF] text-[#0B5D35]"
        value={orangeMoney ?? "non ajoute"}
      />
      <PaymentRow
        label="Moov Money"
        tone="bg-[#F2F4F7] text-[#475467]"
        value={moovMoney ?? "non ajoute"}
      />
      <PaymentRow
        label="Compte bancaire"
        tone="bg-[#F2F4F7] text-[#475467]"
        value={bankAccount ?? "non ajoute"}
      />

      <div className="flex flex-wrap gap-3 pt-1">
        <button
          className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
          onClick={() => setIsEditing((current) => !current)}
          type="button"
        >
          {isEditing ? "Refermer" : "Gerer les moyens de paiement"}
        </button>
      </div>

      {isEditing ? (
        <form action={saveSellerPaymentMethodsAction} className="grid gap-4 rounded-[20px] border border-[#E4E7EC] bg-[#FCFDFC] p-4">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Orange Money</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={orangeMoney ?? ""}
                name="orange_money"
                placeholder="+226 70 00 00 00"
                type="text"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Moov Money</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={moovMoney ?? ""}
                name="moov_money"
                placeholder="+226 XX XX XX XX"
                type="text"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-[#344054]">
              <span>Compte bancaire</span>
              <input
                className="rounded-[18px] border border-[#D0D5DD] bg-white px-4 py-3 text-sm text-[#101820] outline-none transition focus:border-[#0B5D35] focus:ring-4 focus:ring-[#0B5D35]/10"
                defaultValue={bankAccount ?? ""}
                name="bank_account"
                placeholder="Reference ou IBAN"
                type="text"
              />
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-5 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-white"
              onClick={() => setIsEditing(false)}
              type="button"
            >
              Annuler
            </button>
            <button
              className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
              type="submit"
            >
              Enregistrer
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
