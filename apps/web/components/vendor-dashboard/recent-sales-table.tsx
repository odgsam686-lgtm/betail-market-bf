type RecentSale = {
  animal: string;
  client: string;
  status: string;
  amount: string;
};

type RecentSalesTableProps = {
  sales: readonly RecentSale[];
};

const statusToneMap: Record<string, string> = {
  Reserve: "bg-[#FFF4E5] text-[#9A6700]",
  Paye: "bg-[#EAF7EF] text-[#0B5D35]",
  "Livraison prevue": "bg-[#EEF4FF] text-[#175CD3]"
};

function StatusBadge({ status }: { status: string }) {
  const tone = statusToneMap[status] ?? "bg-[#F2F4F7] text-[#344054]";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${tone}`}
    >
      {status}
    </span>
  );
}

export function RecentSalesTable({ sales }: RecentSalesTableProps) {
  return (
    <div className="rounded-[20px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.03em] text-[#101820]">
            Ventes recentes
          </h2>
          <p className="mt-1 text-sm text-[#667085]">
            Les dernieres transactions visibles en un coup d&apos;oeil.
          </p>
        </div>
        <button
          className="hidden rounded-full border border-[#D0D5DD] px-4 py-2 text-sm font-semibold text-[#0B5D35] transition hover:border-[#0B5D35] hover:bg-[#F4FBF6] md:inline-flex"
          type="button"
        >
          Voir toutes les ventes
        </button>
      </div>

      <div className="space-y-4 md:hidden">
        {sales.map((sale) => (
          <article
            className="rounded-[18px] border border-[#EAECF0] bg-[#FCFDFC] p-4"
            key={`${sale.animal}-${sale.client}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#101820]">{sale.animal}</h3>
                <p className="mt-1 text-sm text-[#667085]">{sale.client}</p>
              </div>
              <StatusBadge status={sale.status} />
            </div>
            <p className="mt-4 text-sm font-semibold text-[#101820]">{sale.amount}</p>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full border-separate border-spacing-y-3 text-left">
          <thead>
            <tr className="text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
              <th className="pb-1 pr-4">Animal</th>
              <th className="pb-1 pr-4">Client</th>
              <th className="pb-1 pr-4">Statut</th>
              <th className="pb-1">Montant</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => (
              <tr
                className="rounded-[18px] bg-[#FCFDFC] text-sm text-[#101820]"
                key={`${sale.animal}-${sale.client}`}
              >
                <td className="rounded-l-[18px] border-y border-l border-[#EAECF0] px-4 py-4 font-semibold">
                  {sale.animal}
                </td>
                <td className="border-y border-[#EAECF0] px-4 py-4 text-[#475467]">
                  {sale.client}
                </td>
                <td className="border-y border-[#EAECF0] px-4 py-4">
                  <StatusBadge status={sale.status} />
                </td>
                <td className="rounded-r-[18px] border-y border-r border-[#EAECF0] px-4 py-4 font-semibold">
                  {sale.amount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        className="mt-6 inline-flex rounded-full border border-[#D0D5DD] px-4 py-2 text-sm font-semibold text-[#0B5D35] transition hover:border-[#0B5D35] hover:bg-[#F4FBF6] md:hidden"
        type="button"
      >
        Voir toutes les ventes
      </button>
    </div>
  );
}
