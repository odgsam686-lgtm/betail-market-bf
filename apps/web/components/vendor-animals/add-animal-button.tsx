import Link from "next/link";

type AddAnimalButtonProps = {
  fullWidth?: boolean;
};

export function AddAnimalButton({ fullWidth = false }: AddAnimalButtonProps) {
  return (
    <Link
      className={`inline-flex items-center justify-center rounded-full bg-[#0B5D35] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(11,93,53,0.18)] transition hover:-translate-y-0.5 hover:bg-[#084A2B] ${
        fullWidth ? "w-full sm:w-auto" : ""
      }`}
      href="/vendeur/annonces/nouvelle?openGallery=1"
    >
      + Ajouter un animal
    </Link>
  );
}
