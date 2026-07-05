"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { signOut } from "@/app/connexion/actions";
import { SellerAvatar } from "@/components/seller-avatar";
import { ZetaLogoMark } from "@/components/zeta-logo-mark";
import { getDashboardPath, type UserSession } from "@/lib/auth/shared";

const navigation = [
  { href: "/", label: "Accueil" },
  { href: "/catalogue", label: "Catalogue" },
  { href: "/#how-it-works", label: "Comment ca marche" }
];

type SiteHeaderProps = {
  session: UserSession | null;
  showAccountActions?: boolean;
  showHomeLink?: boolean;
};

function NotificationBellButton({
  href,
  unreadNotifications
}: {
  href: string;
  unreadNotifications: number;
}) {
  return (
    <Link
      aria-label={`Notifications (${unreadNotifications} non lues)`}
      className="header-notification-button relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D0D5DD] bg-white text-[#101820] transition hover:border-[#0B5D35] hover:bg-[#F7FBF8] hover:text-[#0B5D35]"
      href={href}
      title="Notifications"
    >
      <NotificationBellIcon />
      <span
        className={`absolute -right-1 -top-1 inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-1 text-[11px] font-semibold leading-none ${
          unreadNotifications > 0
            ? "bg-[#0B5D35] text-white"
            : "bg-[#F2F4F7] text-[#667085]"
        }`}
      >
        {unreadNotifications > 99 ? "99+" : unreadNotifications}
      </span>
    </Link>
  );
}

function NotificationBellIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M15 17H9M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21S18 15 18 8ZM13.73 21A2 2 0 0 1 10.27 21"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export function SiteHeader({
  session,
  showAccountActions = true,
  showHomeLink = true
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isSellerScope = pathname.startsWith("/vendeur");
  const notificationsHref = isSellerScope
    ? "/vendeur/notifications"
    : "/dashboard/notifications";
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const visibleNavigation = showHomeLink
    ? navigation
    : navigation.filter((item) => item.href !== "/");

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!session) {
      setUnreadNotifications(0);
      return;
    }

    const controller = new AbortController();

    async function loadUnreadCount() {
      try {
        const response = await fetch(
          `/api/notifications/unread-count?scope=${isSellerScope ? "seller" : "buyer"}`,
          {
            cache: "no-store",
            signal: controller.signal
          }
        );

        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as { unreadCount?: number };
        setUnreadNotifications(
          typeof data.unreadCount === "number" ? data.unreadCount : 0
        );
      } catch {
        if (!controller.signal.aborted) {
          setUnreadNotifications(0);
        }
      }
    }

    void loadUnreadCount();

    return () => controller.abort();
  }, [isSellerScope, session]);

  return (
    <header className={`container topbar ${isMobileMenuOpen ? "topbar-mobile-open" : ""}`}>
      <div className="topbar-brand-row">
        <Link className="brand" href="/">
          <span className="brand-mark">
            <ZetaLogoMark className="h-9 w-9" />
          </span>
          <span className="brand-copy">
            <strong>Zeta Betail</strong>
            <small>Marketplace de betail, volaille et reservation securisee</small>
          </span>
        </Link>
        <button
          aria-controls="site-header-mobile-panel"
          aria-expanded={isMobileMenuOpen}
          aria-label={isMobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className={`mobile-nav-toggle ${isMobileMenuOpen ? "is-open" : ""}`}
          onClick={() => setIsMobileMenuOpen((current) => !current)}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <nav
        aria-label="Navigation principale"
        className={`nav-links ${isMobileMenuOpen ? "is-open" : ""}`}
        id="site-header-mobile-panel"
      >
        {visibleNavigation.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>

      {showAccountActions ? (
        <div
          className={`header-actions ${session ? "header-actions-authenticated" : "header-actions-guest"} ${
            isMobileMenuOpen ? "is-open" : ""
          }`}
        >
          {session ? (
            <>
              <NotificationBellButton
                href={notificationsHref}
                unreadNotifications={unreadNotifications}
              />
              <Link className="role-chip" href={getDashboardPath(session.role)}>
                <SellerAvatar
                  className="shadow-none"
                  name={session.fullName}
                  size="sm"
                  src={session.avatarUrl ?? null}
                />
                <span className="role-chip-label">Mon compte : {session.fullName}</span>
              </Link>
              <form action={signOut}>
                <button className="button button-secondary header-button" type="submit">
                  Se deconnecter
                </button>
              </form>
            </>
          ) : (
            <>
              <Link className="button button-secondary header-button" href="/connexion">
                Se connecter
              </Link>
              <Link className="button button-primary header-button" href="/vendeur/dashboard">
                Vendre un animal
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="header-actions header-actions-placeholder">
          {session ? (
            <NotificationBellButton
              href={notificationsHref}
              unreadNotifications={unreadNotifications}
            />
          ) : (
            <div aria-hidden="true" className="h-12 w-12" />
          )}
        </div>
      )}
    </header>
  );
}
