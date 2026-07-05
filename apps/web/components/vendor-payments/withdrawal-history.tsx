import type { SellerWithdrawalItem } from "@/lib/types";

type WithdrawalHistoryProps = {
  items: readonly SellerWithdrawalItem[];
};

export function WithdrawalHistory({ items }: WithdrawalHistoryProps) {
  return (
    <section className="rounded-[20px] border border-[#E4E7EC] bg-white p-4 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="mb-3">
        <h2 className="text-lg font-semibold tracking-[-0.04em] text-[#101820]">
          Historique des retraits
        </h2>
      </div>

      {items.length > 0 ? (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              className="flex flex-col gap-2 rounded-[14px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              key={item.id}
            >
              <div>
                <p className="text-sm font-semibold text-[#101820]">{item.id}</p>
                <p className="mt-1 text-sm text-[#667085]">{item.amount}</p>
                {item.requestedAt ? (
                  <p className="mt-1 text-xs text-[#98A2B3]">Demande le {item.requestedAt}</p>
                ) : null}
              </div>
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                  item.status === "Traite"
                    ? "bg-[#EAF7EF] text-[#0B5D35]"
                    : item.status === "Refuse"
                      ? "bg-[#FFF0F0] text-[#B42318]"
                      : "bg-[#FFF4E5] text-[#9A6700]"
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[14px] border border-dashed border-[#D0D5DD] bg-[#FCFDFC] px-4 py-6 text-sm text-[#667085]">
          Aucun retrait enregistre pour l'instant.
        </div>
      )}
    </section>
  );
}
