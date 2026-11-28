"use client";

import BrandSelect from '@/components/ui/BrandSelect';

import { useCallback, useEffect, useState } from "react";

import type { ReactNode } from "react";
import type { AxiosError } from "axios";

import { io } from "socket.io-client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Activity,
  ArrowUpRight,
  Eye,
  Loader2,
  Package,
  RefreshCw,
  Star,
  Users2,
  Warehouse,
} from "lucide-react";

import { toast } from "sonner";

import Axios from "@/hooks/useAxios";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/* =========================================================
   TYPES
========================================================= */

type Metric = {
  label: string;
  value: number;
};

type Overview = {
  totals: {
    products: number;
    publishedProducts: number;
    orders: number;
    completedOrders: number;
    pendingOrders: number;
    users: number;
    reviews: number;
    media: number;
    wishlistItems: number;
    activeCoupons: number;
  };

  revenue: {
    total: number;
    completed: number;
    averageOrderValue: number;
  };

  inventory: {
    totalStock: number;
    reservedStock: number;
    lowStockProducts: number;
    outOfStockProducts: number;
  };

  engagement: {
    totalProductViews: number;
    averageViewsPerProduct: number;
  };
};

type Sales = {
  totalOrders: number;
  totalRevenue: number;
  completedRevenue: number;
  averageOrderValue: number;

  ordersByStatus: Metric[];

  ordersByChannel: Metric[];

  dailyRevenue: {
    date: string;
    orders: number;
    revenue: number;
  }[];
};

type Products = {
  totals: {
    products: number;
    publishedProducts: number;
    featuredProducts: number;
    trendingProducts: number;
    newArrivalProducts: number;
    totalViews: number;
  };

  productsByStockStatus: Metric[];

  productsByCategory: Metric[];

  topViewedProducts: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    viewCount: number;
  }[];
};

type Customers = {
  totals: {
    users: number;
    activeUsers: number;
    inactiveUsers: number;
    suspendedUsers: number;
    newUsers: number;
    wishlistItems: number;
    reviews: number;
  };

  latestUsers: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    status: string;
    type: string;
    createdAt: string;
  }[];
};

type VisitorAnalytics = {
  liveVisitors: number;
  weeklyVisitors: number;
  monthlyVisitors: number;

  dailyVisitors: {
    date: string;
    visitors: number;
  }[];
};

/* =========================================================
   EMPTY DATA
========================================================= */

const empty: {
  overview: Overview;
  sales: Sales;
  products: Products;
  customers: Customers;
} = {
  overview: {
    totals: {
      products: 0,
      publishedProducts: 0,
      orders: 0,
      completedOrders: 0,
      pendingOrders: 0,
      users: 0,
      reviews: 0,
      media: 0,
      wishlistItems: 0,
      activeCoupons: 0,
    },

    revenue: {
      total: 0,
      completed: 0,
      averageOrderValue: 0,
    },

    inventory: {
      totalStock: 0,
      reservedStock: 0,
      lowStockProducts: 0,
      outOfStockProducts: 0,
    },

    engagement: {
      totalProductViews: 0,
      averageViewsPerProduct: 0,
    },
  },

  sales: {
    totalOrders: 0,
    totalRevenue: 0,
    completedRevenue: 0,
    averageOrderValue: 0,
    ordersByStatus: [],
    ordersByChannel: [],
    dailyRevenue: [],
  },

  products: {
    totals: {
      products: 0,
      publishedProducts: 0,
      featuredProducts: 0,
      trendingProducts: 0,
      newArrivalProducts: 0,
      totalViews: 0,
    },

    productsByStockStatus: [],
    productsByCategory: [],
    topViewedProducts: [],
  },

  customers: {
    totals: {
      users: 0,
      activeUsers: 0,
      inactiveUsers: 0,
      suspendedUsers: 0,
      newUsers: 0,
      wishlistItems: 0,
      reviews: 0,
    },

    latestUsers: [],
  },
};

const emptyVisitors: VisitorAnalytics = {
  liveVisitors: 0,
  weeklyVisitors: 0,
  monthlyVisitors: 0,
  dailyVisitors: [],
};

/* =========================================================
   HELPERS
========================================================= */

const errorMessage = (error: unknown) =>
  (error as AxiosError<{ message?: string }>)?.response
    ?.data?.message ||
  "Unable to load dashboard analytics.";

const unwrap = (value: unknown) =>
  (value as { data?: unknown })?.data ?? value;

const getSocketUrl = () =>
  process.env.NEXT_PUBLIC_SERVER_URL?.replace(
    /\/api\/v1\/?$/,
    "",
  ) || undefined;

/* =========================================================
   MAIN DASHBOARD
========================================================= */

export default function DashboardOverview() {
  const [data, setData] = useState(empty);

  const [visitors, setVisitors] =
    useState<VisitorAnalytics>(emptyVisitors);

  const [pendingReviews, setPendingReviews] =
    useState(0);

  const [loading, setLoading] = useState(true);

  const [days, setDays] = useState("30");

  /* =======================================================
     LOAD DASHBOARD DATA
  ======================================================= */

  const load = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      const params = new URLSearchParams({
        limit: "10",
      });

      const end = new Date();

      const start = new Date();

      start.setDate(
        end.getDate() - Number(days) + 1,
      );

      params.set(
        "startDate",
        `${dateInput(start)}T00:00:00`,
      );

      params.set(
        "endDate",
        `${dateInput(end)}T23:59:59`,
      );

      const [
        overview,
        sales,
        products,
        customers,
        pendingReviewResponse,
        visitorResponse,
      ] = await Promise.all([
        ...[
          "overview",
          "sales",
          "products",
          "customers",
        ].map((name) =>
          Axios.get(
            `/analytics/${name}?${params.toString()}`,
            {
              withCredentials: true,
            },
          ),
        ),

        Axios.get(
          "/reviews?status=false&page=1&limit=1",
          {
            withCredentials: true,
          },
        ),

        Axios.get("/analytics/visitors", {
          withCredentials: true,
        }),
      ]);

      setData({
        overview: unwrap(overview.data) as Overview,

        sales: unwrap(sales.data) as Sales,

        products: unwrap(products.data) as Products,

        customers:
          unwrap(customers.data) as Customers,
      });

      const pendingPayload =
        unwrap(
          pendingReviewResponse.data,
        ) as {
          meta?: {
            total?: number;
          };

          items?: unknown[];
        };

      setPendingReviews(
        Number(
          pendingPayload.meta?.total ??
            pendingPayload.items?.length ??
            0,
        ),
      );

      setVisitors(
        unwrap(
          visitorResponse.data,
        ) as VisitorAnalytics,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [days]);

  /* =======================================================
     LOAD WHEN DAYS CHANGES
  ======================================================= */

  useEffect(() => {
    const timer = window.setTimeout(
      () => void load(),
      0,
    );

    return () => window.clearTimeout(timer);
  }, [load]);

  /* =======================================================
     SOCKET.IO LIVE VISITORS
  ======================================================= */

  useEffect(() => {
    const socket = io(getSocketUrl(), {
      transports: ["websocket", "polling"],
      withCredentials: true,
    });

    socket.emit("dashboard:subscribe");
    socket.emit("visitor:subscribe");

    socket.on("dashboard:changed", () => {
      void load(false);
    });

    socket.on(
      "visitor:summary",
      (summary: VisitorAnalytics) => {
        setVisitors(summary);
      },
    );

    return () => {
      socket.disconnect();
    };
  }, [load]);

  /* =======================================================
     UI
  ======================================================= */

  return (
    <section
      className="
        mx-auto max-w-[1600px] space-y-6 p-4
        sm:p-6
        lg:p-8
        [&_button]:cursor-pointer
        [&_button:disabled]:cursor-not-allowed
      "
    >
      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">
            Overview
          </p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-secondary">
            Dashboard
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            A live view of your store operations,
            sales and catalog health.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <BrandSelect
            value={days}
            onChange={(event) =>
              setDays(event.target.value)
            }
            className="h-9 rounded-lg border bg-white px-3 text-sm"
          >
            <option value="7">
              Last 7 days
            </option>

            <option value="30">
              Last 30 days
            </option>

            <option value="90">
              Last 90 days
            </option>
          </BrandSelect>

          <Button
            variant="outline"
            size="icon"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Refresh dashboard"
          >
            <RefreshCw
              className={
                loading
                  ? "size-4 animate-spin"
                  : "size-4"
              }
            />
          </Button>
        </div>
      </div>

      {/* ===================================================
          LOADING
      =================================================== */}

      {loading ? (
        <Loading />
      ) : (
        <>
          {/* ===============================================
              QUICK STATS
          =============================================== */}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <QuickStat
              label="Published products"
              value={`${data.overview.totals.publishedProducts}/${data.overview.totals.products}`}
              icon={
                <Package className="size-4" />
              }
            />

            <QuickStat
              label="Active coupons"
              value={String(
                data.overview.totals.activeCoupons,
              )}
              icon={
                <Activity className="size-4" />
              }
            />

            <QuickStat
              label="Pending reviews"
              value={String(pendingReviews)}
              icon={
                <Star className="size-4" />
              }
            />

            <QuickStat
              label="Media assets"
              value={String(
                data.overview.totals.media,
              )}
              icon={
                <Warehouse className="size-4" />
              }
            />
          </div>

          {/* ===============================================
              MAIN METRICS
          =============================================== */}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              label="Live visitors"
              value={visitors.liveVisitors.toLocaleString()}
              note="active on site now"
              icon={
                <Activity className="size-4" />
              }
              accent
            />

            <MetricCard
              label="Weekly visitors"
              value={visitors.weeklyVisitors.toLocaleString()}
              note="unique visitors in 7 days"
              icon={
                <Users2 className="size-4" />
              }
            />

            <MetricCard
              label="Monthly visitors"
              value={visitors.monthlyVisitors.toLocaleString()}
              note="unique visitors in 30 days"
              icon={
                <Eye className="size-4" />
              }
            />

            <MetricCard
              label="Customers"
              value={data.overview.totals.users.toLocaleString()}
              note={`${data.customers.totals.newUsers} new in period`}
              icon={
                <Users2 className="size-4" />
              }
            />

            <MetricCard
              label="Product views"
              value={data.overview.engagement.totalProductViews.toLocaleString()}
              note={`${data.overview.engagement.averageViewsPerProduct.toFixed(1)} avg per product`}
              icon={
                <Eye className="size-4" />
              }
            />
          </div>

          {/* ===============================================
              VISITOR TREND
          =============================================== */}

          <ChartCard title="Visitor trend">
            <VisitorChart
              points={visitors.dailyVisitors}
            />
          </ChartCard>

          {/* ===============================================
              PRODUCTS BY CATEGORY
          =============================================== */}

          <ChartCard title="Products by category">
            <CategoryBarChart
              points={
                data.products.productsByCategory
              }
            />
          </ChartCard>

          {/* ===============================================
              BOTTOM CARDS
          =============================================== */}

          <div className="grid gap-5 xl:grid-cols-3">
            {/* ---------------------------------------------
                TOP VIEWED PRODUCTS
            --------------------------------------------- */}

            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-secondary">
                  Top viewed products
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-3">
                {data.products.topViewedProducts
                  .length ? (
                  data.products.topViewedProducts
                    .slice(0, 5)
                    .map((item, index) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3"
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {index + 1}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-secondary">
                            {item.name}
                          </p>

                          <p className="truncate text-xs text-muted-foreground">
                            {item.sku}
                          </p>
                        </div>

                        <span className="text-sm font-semibold text-secondary">
                          {item.viewCount.toLocaleString()}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            views
                          </span>
                        </span>
                      </div>
                    ))
                ) : (
                  <Empty text="No product views yet." />
                )}
              </CardContent>
            </Card>

            {/* ---------------------------------------------
                CUSTOMER PULSE
            --------------------------------------------- */}

            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-secondary">
                  Customer pulse
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Mini
                    label="Active customers"
                    value={data.customers.totals.activeUsers.toLocaleString()}
                  />

                  <Mini
                    label="New customers"
                    value={data.customers.totals.newUsers.toLocaleString()}
                  />

                  <Mini
                    label="Reviews"
                    value={data.customers.totals.reviews.toLocaleString()}
                  />

                  <Mini
                    label="Wishlists"
                    value={data.customers.totals.wishlistItems.toLocaleString()}
                  />
                </div>

                <div className="border-t pt-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Latest customers
                  </p>

                  {data.customers.latestUsers
                    .slice(0, 3)
                    .map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between border-b py-2 last:border-0"
                      >
                        <span className="truncate text-sm text-secondary">
                          {user.name}
                        </span>

                        <span className="text-xs text-muted-foreground">
                          {formatDate(
                            user.createdAt,
                          )}
                        </span>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </section>
  );
}

/* =========================================================
   CHART CARD
========================================================= */

function ChartCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg text-secondary">
          {title}
        </CardTitle>
      </CardHeader>

      <CardContent>{children}</CardContent>
    </Card>
  );
}

/* =========================================================
   VISITOR LINE CHART
========================================================= */

function VisitorChart({
  points,
}: {
  points: VisitorAnalytics["dailyVisitors"];
}) {
  if (!points.length) {
    return (
      <Empty text="No visitor data yet." />
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer
        width="100%"
        height="100%"
      >
        <LineChart
          data={points}
          margin={{
            top: 10,
            right: 15,
            left: -18,
            bottom: 0,
          }}
        >
          <defs>
            <linearGradient
              id="visitorLineGradient"
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop
                offset="0%"
                stopColor="#06b6d4"
              />

              <stop
                offset="50%"
                stopColor="#6366f1"
              />

              <stop
                offset="100%"
                stopColor="#ec4899"
              />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
          />

          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{
              fontSize: 12,
            }}
            tickMargin={8}
          />

          <YAxis
            allowDecimals={false}
            tick={{
              fontSize: 12,
            }}
          />

          <Tooltip
            labelFormatter={(value) =>
              formatDate(String(value))
            }
            formatter={(value) => [
              Number(value).toLocaleString(),
              "Visitors",
            ]}
          />

          <Line
            type="monotone"
            dataKey="visitors"
            stroke="url(#visitorLineGradient)"
            strokeWidth={4}
            dot={{
              r: 4,
              fill: "#6366f1",
              stroke: "#ffffff",
              strokeWidth: 2,
            }}
            activeDot={{
              r: 7,
              fill: "#ec4899",
              stroke: "#ffffff",
              strokeWidth: 3,
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* =========================================================
   CATEGORY BAR CHART
========================================================= */

function CategoryBarChart({
  points,
}: {
  points: Metric[];
}) {
  if (!points.length) {
    return (
      <Empty text="No category data available." />
    );
  }

  const chartData = points.slice(0, 10);

  const colors = [
    "#7c3aed",
    "#ec4899",
    "#f97316",
    "#06b6d4",
    "#10b981",
    "#eab308",
    "#3b82f6",
    "#ef4444",
    "#8b5cf6",
    "#14b8a6",
  ];

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer
        width="100%"
        height="100%"
      >
        <BarChart
          data={chartData}
          margin={{
            top: 10,
            right: 15,
            left: -10,
            bottom: 35,
          }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
          />

          <XAxis
            dataKey="label"
            angle={-25}
            textAnchor="end"
            interval={0}
            tick={{
              fontSize: 11,
            }}
          />

          <YAxis
            allowDecimals={false}
            tick={{
              fontSize: 11,
            }}
          />

          <Tooltip
            formatter={(value) => [
              Number(value).toLocaleString(),
              "Products",
            ]}
          />

          <Bar
            dataKey="value"
            radius={[
              8,
              8,
              0,
              0,
            ]}
            maxBarSize={55}
          >
            {chartData.map(
              (entry, index) => (
                <Cell
                  key={`${entry.label}-${index}`}
                  fill={
                    colors[
                      index % colors.length
                    ]
                  }
                />
              ),
            )}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* =========================================================
   METRIC CARD
========================================================= */

function MetricCard({
  label,
  value,
  note,
  icon,
  accent = false,
}: {
  label: string;
  value: string;
  note: string;
  icon: ReactNode;
  accent?: boolean;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {label}
          </p>

          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </span>
        </div>

        <p
          className={`mt-4 text-3xl font-semibold ${
            accent
              ? "text-primary"
              : "text-secondary"
          }`}
        >
          {value}
        </p>

        <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
          <ArrowUpRight className="size-3 text-primary" />

          {note}
        </p>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   QUICK STAT
========================================================= */

function QuickStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="flex items-center gap-3 p-4">
        <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-primary">
          {icon}
        </span>

        <div>
          <p className="text-xs text-muted-foreground">
            {label}
          </p>

          <p className="mt-1 font-semibold text-secondary">
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   MINI CARD
========================================================= */

function Mini({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">
        {label}
      </p>

      <p className="mt-1 text-lg font-semibold text-secondary">
        {value}
      </p>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function Empty({
  text,
}: {
  text: string;
}) {
  return (
    <div className="flex min-h-24 items-center justify-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}

/* =========================================================
   LOADING
========================================================= */

function Loading() {
  return (
    <div className="flex min-h-[600px] items-center justify-center text-muted-foreground">
      <Loader2 className="mr-2 animate-spin text-primary" />

      Loading dashboard overview...
    </div>
  );
}

/* =========================================================
   DATE INPUT
========================================================= */

function dateInput(date: Date) {
  return `${date.getFullYear()}-${String(
    date.getMonth() + 1,
  ).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

/* =========================================================
   FORMAT DATE
========================================================= */

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
      });
}
