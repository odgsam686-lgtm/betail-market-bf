import Link from "next/link";

import { SaleStatusBadge } from "@/components/vendor-sales/sale-status-badge";
import type { SellerSaleItem } from "@/lib/types";

type SalesTableProps = {
  sales: readonly SellerSaleItem[];
};

export function SalesTable({ sales }: SalesTableProps) {
  return (
    <div className="hidden overflow-x-auto rounded-[24px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)] lg:block">
      <table className="min-w-full border-separate border-spacing-y-3 text-left">
        <thead>
          <tr className="text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            <th className="px-4 pb-1">Animal</th>
            <th className="px-4 pb-1">Client</th>
            <th className="px-4 pb-1">Montant</th>
            <th className="px-4 pb-1">Statut</th>
            <th className="px-4 pb-1">Action</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            <tr className="text-sm text-[#101820]" key={sale.id}>
              <td className="rounded-l-[18px] border-y border-l border-[#EAECF0] bg-[#FCFDFC] px-4 py-4 font-semibold">
                <div>
                  <p>{sale.animal}</p>
                  <p className="mt-1 text-xs font-medium uppercase tracking-[0.06em] text-[#667085]">
                    {sale.orderRef}
                  </p>
                </div>
              </td>
              <td className="border-y border-[#EAECF0] bg-[#FCFDFC] px-4 py-4 text-[#475467]">
                {sale.client}
              </td>
              <td className="border-y border-[#EAECF0] bg-[#FCFDFC] px-4 py-4 font-semibold">
                {sale.amount}
              </td>
              <td className="border-y border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <SaleStatusBadge status={sale.status} />
              </td>
              <td className="rounded-r-[18px] border-y border-r border-[#EAECF0] bg-[#FCFDFC] px-4 py-4">
                <div className="flex flex-wrap gap-2">
                  <Link
                    className="inline-flex items-center justify-center rounded-full border border-[#D0D5DD] px-3 py-2 text-xs font-semibold text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8]"
                    href={`/vendeur/ventes/${sale.id}`}
                  >
                    Voir details
                  </Link>
                  <a
                    className="inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#084A2B]"
                    href={`tel:${sale.clientPhone}`}
                  >
                    Contacter client
                  </a>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
