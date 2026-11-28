"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { AppSidebar } from "@/components/DashboardComponants/AppSidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { clearStoredAuthUser } from "@/lib/auth-storage";
import { logoutUser } from "@/services/auth.service";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import SiteLogo from "@/components/Share/SiteLogo";
import Loading from "@/app/loading";

export default function DashboardFrame({ children }: { children: ReactNode }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, logoutLocalUser } = useAuth();
  const settings = useSiteSettings();
  const isLegacyAdmin = user?.type === "ADMIN" && !user.roles?.length;
  const isAdmin = isLegacyAdmin || Boolean(user?.permissions?.includes("*"));
  const hasAnyPermission = Boolean(user?.permissions?.length) || isLegacyAdmin;
  const routePermission: Record<string, string> = {
    brands: "brands.read", categories: "categories.read", products: "products.read",
    banners: "banners.read", seo: "seo.read", settings: "settings.read", media: "media.read",
    reviews: "reviews.read", users: "users.read", reports: "reports.read", "activity-logs": "activity-logs.read",
    orders: "orders.read",
    roles: "roles.read",
  };
  const routeSection = pathname.split("/")[2];
  const requiredPermission = routePermission[routeSection];
  const permissions = user?.permissions || [];
  const hasRoutePermission = Boolean(requiredPermission && (
    permissions.includes("*") || permissions.includes(requiredPermission) ||
    permissions.includes(`${requiredPermission.split(".")[0]}.manage`) || permissions.includes("manage")
  ));
  const isUserAllowedRoute = pathname === "/dashboard" || pathname === "/dashboard/profile" || hasRoutePermission || isLegacyAdmin;
  const canEnterDashboard = isAdmin || hasAnyPermission;

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!canEnterDashboard && !isUserAllowedRoute) {
      router.replace("/dashboard");
    }
  }, [canEnterDashboard, isLoading, isUserAllowedRoute, pathname, router, user]);

  useEffect(() => {
    const closeProfile = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", closeProfile);
    return () => document.removeEventListener("mousedown", closeProfile);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await logoutUser();
      toast.success("Logged out successfully");
    } catch {
      toast.info("Signed out from this device");
    } finally {
      clearStoredAuthUser();
      logoutLocalUser();
      setProfileOpen(false);
      setLoggingOut(false);
      router.push("/login");
    }
  };

  const initials = (user?.name || user?.email || "A")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  if (
    isLoading ||
    !user ||
    (!canEnterDashboard && !isUserAllowedRoute)
  ) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background text-muted-foreground">
        <Loading></Loading>
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen>
      <AppSidebar />
      <SidebarInset className="bg-white ">
        <div className="flex min-h-svh flex-col ">
          <header className="sticky top-0 z-20 shadow-md shadow-primary/20 bg-primary/10 backdrop-blur-xl">
            <div className="flex min-h-16 items-center gap-3 px-4 py-3 lg:px-6">
              <SidebarTrigger className="-ml-1 cursor-pointer text-secondary" />
              <div className="flex items-center gap-3 border-l border-border/70 pl-3">
                <SiteLogo
                  width={38}
                  height={38}
                  className="size-9 rounded-xl object-contain"
                  priority
                />
                <div className="hidden sm:block">
                  <p className="text-sm font-semibold leading-tight text-secondary">
                    {settings.siteName || "Store"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {canEnterDashboard ? "Admin dashboard" : "User dashboard"}
                  </p>
                </div>
              </div>
              <div ref={profileRef} className="relative ml-auto">
                <button
                  type="button"
                  aria-label="Open user menu"
                  aria-expanded={profileOpen}
                  onClick={() => setProfileOpen((current) => !current)}
                  className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-secondary transition-colors hover:bg-primary/10"
                >
                  <span className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-secondary text-xs font-bold text-white">
                    {user?.avatar && user.avatar !== "Null" ? (
                      <Image
                        src={user.avatar}
                        alt={user.name || "User avatar"}
                        width={36}
                        height={36}
                        className="size-full object-cover"
                      />
                    ) : (
                      initials
                    )}
                  </span>
                  <span className="hidden max-w-32 text-left sm:block">
                    <span className="block truncate text-sm font-semibold">
                      {user?.name || "Admin"}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {user?.email || "Account"}
                    </span>
                  </span>
                  <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border bg-white p-1.5 shadow-xl">
                    <div className="border-b px-3 py-2.5 sm:hidden">
                      <p className="truncate text-sm font-semibold text-secondary">
                        {user.name || "Account"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email || "Account"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        router.push("/dashboard/profile");
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-secondary transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      <UserRound className="size-4 text-muted-foreground" />
                      User profile
                    </button>
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LogOut className="size-4" />
                      {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className="flex-1">{children}</main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
