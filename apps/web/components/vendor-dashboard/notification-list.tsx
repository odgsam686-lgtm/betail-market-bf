type NotificationListProps = {
  items: string[];
};

export function NotificationList({ items }: NotificationListProps) {
  return (
    <div className="rounded-[20px] border border-[#E4E7EC] bg-white p-6 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-[-0.03em] text-[#101820]">
          Notifications
        </h2>
        <p className="mt-1 text-sm text-[#667085]">
          Les signaux importants pour rester reactif sans vous perdre.
        </p>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            className="flex items-center gap-3 rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-3"
            key={item}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF8F2] text-lg text-[#0B5D35]">
              <span aria-hidden="true">{"\uD83D\uDD14"}</span>
            </div>
            <p className="text-sm font-medium text-[#344054]">{item}</p>
          </div>
        ))}
      </div>

      <button
        className="mt-6 inline-flex rounded-full border border-[#D0D5DD] px-4 py-2 text-sm font-semibold text-[#0B5D35] transition hover:border-[#0B5D35] hover:bg-[#F4FBF6]"
        type="button"
      >
        Voir toutes les notifications
      </button>
    </div>
  );
}
