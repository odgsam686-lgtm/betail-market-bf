"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";

import { signOut } from "@/app/connexion/actions";
import { SellerAvatar } from "@/components/seller-avatar";
import { ZetaLogoMark } from "@/components/zeta-logo-mark";
import type { UserSession } from "@/lib/auth/shared";

type FloatingSidebarProps = {
  isOpen: boolean;
  onToggle: () => void;
  session: UserSession | null;
};

const menuSections = [
  {
    title: "Navigation",
    items: [
      { href: "/", label: "Accueil" },
      { href: "/dashboard", label: "Tableau de bord" }
    ]
  },
  {
    title: "Vendre",
    items: [
      { href: "/vendeur/animaux", label: "Mes animaux" },
      { href: "/vendeur/ventes", label: "Mes ventes" }
    ]
  },
  {
    title: "Acheter",
    items: [{ href: "/dashboard/commandes", label: "Mes achats" }]
  },
  {
    title: "Suivi",
    items: [
      { href: "/vendeur/commandes", label: "Commandes recues" },
      { href: "/vendeur/paiements", label: "Paiements" }
    ]
  },
  {
    title: "Compte",
    items: [{ href: "/vendeur/parametres", label: "Parametres" }]
  }
] as const;

function getIsActive(pathname: string, href: string) {
  if (href.includes("#")) {
    return false;
  }

  if (href === "/") {
    return pathname === "/";
  }

  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function FloatingSidebar({
  isOpen,
  onToggle,
  session
}: FloatingSidebarProps) {
  const pathname = usePathname();

  const sellerName = useMemo(() => {
    if (session?.fullName?.trim().length) {
      return session.fullName;
    }

    return "Ferme Yamba";
  }, [session]);

  return (
    <aside
      aria-label="Menu lateral compte Zeta"
      className={`left-sidebar ${isOpen ? "is-open" : "is-collapsed"}`}
      id="zeta-left-sidebar"
    >
      <div className="left-sidebar-header">
        <div className="left-sidebar-header-row">
          <div className="left-sidebar-brand">
            <span className="left-sidebar-brand-mark">
              <ZetaLogoMark className="h-8 w-8" />
            </span>
            <div className="left-sidebar-brand-copy">
              <strong>Zeta Betail</strong>
              <span>Compte unique achat et vente</span>
            </div>
          </div>

          <button
            aria-controls="zeta-left-sidebar"
            aria-expanded={isOpen}
            aria-label={isOpen ? "Replier le menu lateral" : "Ouvrir le menu lateral"}
            className="sidebar-toggle-button"
            onClick={onToggle}
            type="button"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className="left-sidebar-scroll">
        <div className="left-sidebar-profile">
          <SellerAvatar
            className="shadow-none"
            name={sellerName}
            size="sm"
            src={session?.avatarUrl ?? null}
          />
          <div className="left-sidebar-profile-copy">
            <strong>{sellerName}</strong>
            <span>Vendez et achetez avec le meme compte</span>
          </div>
        </div>

        <nav className="left-sidebar-nav">
          {menuSections.map((section) => (
            <section className="left-sidebar-section" key={section.title}>
              <p className="left-sidebar-section-label">{section.title}</p>
              <div className="left-sidebar-group">
                {section.items.map((item) => (
                  <Link
                    className={`left-sidebar-link ${getIsActive(pathname, item.href) ? "active" : ""}`}
                    href={item.href}
                    key={item.label}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </nav>

        <form action={signOut} className="left-sidebar-logout">
          <button className="left-sidebar-link logout" type="submit">
            Deconnexion
          </button>
        </form>
      </div>
    </aside>
  );
}
