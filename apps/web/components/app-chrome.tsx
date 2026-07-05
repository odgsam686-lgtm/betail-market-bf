"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { FloatingSidebar } from "@/components/floating-sidebar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { UserSession } from "@/lib/auth/shared";

type AppChromeProps = {
  children: ReactNode;
  session: UserSession | null;
};

export function AppChrome({ children, session }: AppChromeProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isSellerRoute = pathname.startsWith("/vendeur");
  const isWorkspaceRoute =
    pathname.startsWith("/dashboard") || pathname.startsWith("/vendeur");
  const isAuthRoute = pathname.startsWith("/connexion");
  const isCheckoutRoute = pathname.startsWith("/commande");
  const shouldShowIntegratedSidebar = Boolean(session) && !isAuthRoute;
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [hasRequestedSessionRefresh, setHasRequestedSessionRefresh] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia("(max-width: 1120px)");
    const syncSidebarState = () => {
      setIsSidebarOpen(!mediaQuery.matches);
    };

    syncSidebarState();
    mediaQuery.addEventListener("change", syncSidebarState);

    return () => mediaQuery.removeEventListener("change", syncSidebarState);
  }, []);

  useEffect(() => {
    const needsFreshSession = isWorkspaceRoute && !session;

    if (needsFreshSession && !hasRequestedSessionRefresh) {
      setHasRequestedSessionRefresh(true);
      router.refresh();
      return;
    }

    if (!needsFreshSession && hasRequestedSessionRefresh) {
      setHasRequestedSessionRefresh(false);
    }
  }, [
    hasRequestedSessionRefresh,
    isWorkspaceRoute,
    pathname,
    router,
    session
  ]);

  if (isAuthRoute) {
    return <>{children}</>;
  }

  if (shouldShowIntegratedSidebar) {
    return (
      <div
        className={`app-shell app-shell--integrated ${isSidebarOpen ? "is-sidebar-open" : "is-sidebar-collapsed"} ${
          isWorkspaceRoute
            ? isSellerRoute
              ? "seller-route-shell"
              : "workspace-route-shell"
            : "public-account-shell"
        }`}
      >
        <FloatingSidebar
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen((current) => !current)}
          session={session}
        />

        <div className="app-main-column">
          {isWorkspaceRoute ? (
            isSellerRoute ? (
              <div className="seller-route-content">{children}</div>
            ) : (
              <div className="workspace-route-content">{children}</div>
            )
          ) : isCheckoutRoute ? (
            <>
              <SiteHeader
                session={session}
                showAccountActions={false}
                showHomeLink={false}
              />
              {children}
            </>
          ) : (
            <>
              <SiteHeader
                session={session}
                showAccountActions={false}
                showHomeLink={false}
              />
              {children}
              <SiteFooter />
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <SiteHeader session={session} />
      {children}
      <SiteFooter />
    </div>
  );
}
