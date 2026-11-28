import type { ReactNode } from "react";
import DashboardFrame from "@/components/DashboardComponants/DashboardFrame";
export default function PrivateDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <DashboardFrame>{children}</DashboardFrame>;
}
