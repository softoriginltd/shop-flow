"use client";

import Link from "next/link";
import { ArrowRight, UserRound } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DashboardOverview from "@/components/DashboardComponants/DashboardOverview";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardPage() {
  const { user } = useAuth();

  if (user?.type === "ADMIN") {
    return <DashboardOverview />;
  }

  return (
    <section className="mx-auto container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <p className="text-sm font-medium text-primary">My account</p>
        <h1 className="mt-1 text-3xl font-semibold text-secondary">
          Welcome, {user?.name || "User"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage your account details from your personal dashboard.
        </p>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-secondary">
            <UserRound className="size-5 text-primary" />
            Account overview
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Signed in as</p>
            <p className="mt-1 font-medium text-secondary">{user?.email}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Account type: User
            </p>
          </div>
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
          >
            Manage profile
            <ArrowRight className="size-4" />
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
