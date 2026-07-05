import Link from "next/link";

import {
  cancelSellerOrderAction,
  markSellerOrderReadyAction
} from "@/app/vendeur/commandes/actions";
import { OrderStatusBadge } from "@/components/vendor-orders/order-status-badge";
import type { SellerOrderItem } from "@/lib/types";

type OrderCardMobileProps = {
  order: SellerOrderItem;
};

export function OrderCardMobile({ order }: OrderCardMobileProps) {
  return (
    <article className="rounded-[20px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            {order.orderRef}
          </p>
          <h3 className="mt-2 text-base font-semibold text-[#101820]">{order.animal}</h3>
          <p className="mt-1 text-sm text-[#667085]">{order.client}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <dl className="mt-5 grid gap-3 text-sm">
        <div className="rounded-[16px] bg-[#F7F9F8] px-4 py-3">
          <dt className="text-[#667085]">Date livraison</dt>
          <dd className="mt-1 font-semibold text-[#101820]">{order.deliveryLabel}</dd>
        </div>
      </dl>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
          href={`/vendeur/commandes/${order.id}`}
        >
          Voir
        </Link>
        <a
          className="inline-flex w-full items-center justify-center rounded-full bg-[#0B5D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#084A2B]"
          href={`tel:${order.clientPhone}`}
        >
          Contacter client
        </a>
        {order.canMarkReady ? (
          <form action={markSellerOrderReadyAction} className="sm:col-span-2">
            <input name="orderId" type="hidden" value={order.id} />
            <input name="redirectTo" type="hidden" value="/vendeur/commandes" />
            <button
              className="inline-flex w-full items-center justify-center rounded-full border border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
              type="submit"
            >
              Marquer pret
            </button>
          </form>
        ) : null}
        {order.canCancel ? (
          <form action={cancelSellerOrderAction} className="sm:col-span-2">
            <input name="orderId" type="hidden" value={order.id} />
            <input name="redirectTo" type="hidden" value="/vendeur/commandes" />
            <button
              className="inline-flex w-full items-center justify-center rounded-full border border-[#F04438] px-4 py-3 text-sm font-semibold text-[#B42318] transition hover:bg-[#FFF5F4]"
              type="submit"
            >
              Annuler la commande
            </button>
          </form>
        ) : null}
      </div>
    </article>
  );
}
