"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  FileText,
  Layers3,
  LayoutDashboard,
  Settings,
  ShoppingCart,
  Tags,
  Users2,
  Image as ImageIcon,
  MessageSquareQuote,
  ClipboardList,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import SiteLogo from "@/components/Share/SiteLogo";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";

type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  permission?: string;
};

const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Brands", href: "/dashboard/brands", icon: Tags, permission: "brands.read" },
  { title: "Categories", href: "/dashboard/categories", icon: Layers3, permission: "categories.read" },
  { title: "Products", href: "/dashboard/products", icon: ShoppingCart, permission: "products.read" },
  { title: "Orders", href: "/dashboard/orders", icon: ClipboardList, permission: "orders.read" },
  { title: "Banners", href: "/dashboard/banners", icon: ImageIcon, permission: "banners.read" },
  { title: "SEO", href: "/dashboard/seo", icon: SearchCheck, permission: "seo.read" },
  { title: "Settings", href: "/dashboard/settings", icon: Settings, permission: "settings.read" },
  { title: "Media", href: "/dashboard/media", icon: FileText, permission: "media.read" },
  { title: "Reviews", href: "/dashboard/reviews", icon: MessageSquareQuote, permission: "reviews.read" },
  { title: "Roles", href: "/dashboard/roles", icon: ShieldCheck, permission: "roles.read" },
  { title: "Users & Access", href: "/dashboard/users", icon: Users2, permission: "users.read" },
  { title: "Reports", href: "/dashboard/reports", icon: BarChart3, permission: "reports.read" },
  { title: "Activity Logs", href: "/dashboard/activity-logs", icon: Activity, permission: "activity-logs.read" },
];

const userNavItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "My profile", href: "/dashboard/profile", icon: Users2 },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const { user } = useAuth();
  const settings = useSiteSettings();
  const hasPermission = (permission?: string) => {
    if (!permission || user?.type === "ADMIN") return true;
    const permissions = user?.permissions || [];
    const [module] = permission.split(".");
    return permissions.includes("*") || permissions.includes(permission) || permissions.includes(`${module}.manage`) || permissions.includes("manage");
  };
  const hasLegacyFullAccess = user?.type === "ADMIN" && !user.roles?.length;
  const visibleNavItems = hasLegacyFullAccess
    ? navItems
    : user?.permissions?.length
      ? navItems.filter((item) => hasPermission(item.permission))
      : userNavItems;

  return (
    <Sidebar {...props}>
      <SidebarHeader className="gap-3 border-b border-sidebar-border/70 bg-secondary/95 px-4 py-4 text-secondary-foreground">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-white ring-1 ring-white/15">
            <SiteLogo
              width={38}
              height={38}
              className="h-17 w-17 object-contain"
              priority
            />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-md font-semibold leading-tight text-white">
              {settings.siteName || "Store"}
            </h1>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-0 bg-primary/10">
        <SidebarGroup className="px-3 py-3">
          <SidebarMenu className="gap-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    className={cn(
                      "h-11 rounded-xl px-3 text-sm font-medium transition-all",
                      isActive &&
                        "bg-primary text-primary-foreground shadow-md shadow-primary/20",
                    )}
                  >
                    <Link href={item.href}>
                      <Icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />
    </Sidebar>
  );
}

export default AppSidebar;
