type SellerFeedbackBannerProps = {
  tone: "success" | "error";
  title: string;
  message: string;
};

export function SellerFeedbackBanner({
  tone,
  title,
  message
}: SellerFeedbackBannerProps) {
  return (
    <div
      className={`rounded-[20px] border px-5 py-4 shadow-[0_12px_30px_rgba(16,24,32,0.04)] ${
        tone === "success"
          ? "border-[#CFE3D5] bg-white"
          : "border-[#F7D7D9] bg-[#FFF7F7]"
      }`}
    >
      <p
        className={`text-sm font-semibold ${
          tone === "success" ? "text-[#0B5D35]" : "text-[#B42318]"
        }`}
      >
        {title}
      </p>
      <p className="mt-1 text-sm text-[#667085]">{message}</p>
    </div>
  );
}
