import Link from "next/link";

import { PaymentStatusBadge } from "@/components/vendor-payments/payment-status-badge";
import type { SellerPaymentItem } from "@/lib/types";

type PaymentCardMobileProps = {
  payment: SellerPaymentItem;
};

export function PaymentCardMobile({ payment }: PaymentCardMobileProps) {
  return (
    <article className="rounded-[20px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            {payment.orderRef}
          </p>
          <h3 className="mt-2 text-base font-semibold text-[#101820]">{payment.animal}</h3>
          <p className="mt-1 text-sm text-[#667085]">{payment.client}</p>
        </div>
        <PaymentStatusBadge status={payment.status} />
      </div>

      <dl className="mt-5 grid gap-3 text-sm">
        <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
          <dt className="text-[#667085]">Montant</dt>
          <dd className="mt-1 font-semibold text-[#101820]">{payment.amount}</dd>
        </div>
        <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
          <dt className="text-[#667085]">Date</dt>
          <dd className="mt-1 font-semibold text-[#101820]">{payment.dateLabel}</dd>
        </div>
      </dl>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
          href={`/vendeur/paiements/${payment.id}`}
        >
          Voir
        </Link>
        <a
          className="inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
          download
          href={`/vendeur/paiements/${payment.id}/recu`}
        >
          Recu
        </a>
      </div>
    </article>
  );
}
