type TodayPrioritiesProps = {
  priorities: readonly string[];
};

export function TodayPriorities({ priorities }: TodayPrioritiesProps) {
  return (
    <section className="rounded-[22px] border border-[#E4E7EC] bg-white p-5 shadow-[0_18px_45px_rgba(16,24,32,0.04)]">
      <div className="mb-4">
        <h2 className="text-xl font-semibold tracking-[-0.04em] text-[#101820]">
          Priorites aujourd&apos;hui
        </h2>
      </div>

      <div className="space-y-2.5">
        {priorities.map((priority) => (
          <div
            className="flex items-center gap-3 rounded-[16px] border border-[#EAECF0] bg-[#FCFDFC] px-4 py-2.5"
            key={priority}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF8F2] text-[#0B5D35]">
              <span aria-hidden="true">{"\u26A1"}</span>
            </div>
            <p className="text-sm font-medium text-[#344054]">{priority}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
