import Link from "next/link";

import { cancelSellerOrderAction, markSellerOrderReadyAction } from "@/app/vendeur/commandes/actions";
import { OrderStatusBadge } from "@/components/vendor-orders/order-status-badge";
import type { SellerOrderItem } from "@/lib/types";

type OrdersTableProps = {
  orders: readonly SellerOrderItem[];
};

export function OrdersTable({ orders }: OrdersTableProps) {
  return (
    <div className="hidden overflow-x-auto rounded-[24px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)] lg:block">
      <table className="min-w-full border-separate border-spacing-y-3 text-left">
        <thead>
          <tr className="text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            <th className="px-4 pb-1">Animal</th>
            <th className="px-4 pb-1">Client</th>
            <th className="px-4 pb-1">Date livraison</th>
            <th className="px-4 pb-1">Statut</th>
            <th className="px-4 pb-1">Action</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            return (
              <tr className="text-sm text-[#101820]" key={order.id}>
                <td className="rounded-l-[18px] border-y border-l border-[#EAECF0] bg-[#FCFDFC] px-4 py-4 font-semibold">
                  <div>
                    <p>{order.animal}</p>
                    <p className="mt-1 text-xs font-medium uppercase tracking-[0.06em] text-[#667085]">
                      {order.orderRef}
                    </p>
                  </div>
                </td>
                <td className="border-y border-[#EAECF0] bg-[#FCFDFC] px-4 py-4 text-[#475467]">
                  {order.client}
                </td>
                <td className="border-y border-[#EAECF0] bg-[#FCFDFC] px-4 py-4 text-[#475467]">
                  {order.deliveryLabel}
                </td>
                <td className="border-y border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="rounded-r-[18px] border-y border-r border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-3 py-2 text-xs font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                      href={`/vendeur/commandes/${order.id}`}
                    >
                      Voir
                    </Link>
                    <a
                      className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#084A2B]"
                      href={`tel:${order.clientPhone}`}
                    >
                      Contacter client
                    </a>
                    {order.canMarkReady ? (
                      <form action={markSellerOrderReadyAction}>
                        <input name="orderId" type="hidden" value={order.id} />
                        <input name="redirectTo" type="hidden" value="/vendeur/commandes" />
                        <button
                          className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-3 py-2 text-xs font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                          type="submit"
                        >
                          Marquer pret
                        </button>
                      </form>
                    ) : null}
                    {order.canCancel ? (
                      <form action={cancelSellerOrderAction}>
                        <input name="orderId" type="hidden" value={order.id} />
                        <input name="redirectTo" type="hidden" value="/vendeur/commandes" />
                        <button
                          className="inline-flex items-center justify-center rounded-full border border-[#F04438] px-3 py-2 text-xs font-semibold text-[#B42318] transition hover:bg-[#FFF5F4]"
                          type="submit"
                        >
                          Annuler
                        </button>
                      </form>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
