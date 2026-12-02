"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChartConfiguration } from "chart.js";
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  Clock,
  DollarSign,
  Package,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react";
import { dashboardApi } from "@/lib/admin/api";
import type { DashboardData } from "@/lib/admin/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { useIsDark } from "@/lib/theme";
import { ChartCanvas } from "@/components/admin/chart";
import { PageHeader, PaymentBadge, errorMessage } from "@/components/admin/ui";
import { useToast } from "@/components/feedback";
import { StatusBadge } from "@/components/ui";

const PALETTE = ["#b8860b", "#f472b6", "#22c55e", "#f59e0b", "#0ea5e9", "#a855f7", "#ef4444", "#14b8a6"];

function buildCharts(data: DashboardData, dark: boolean): Record<string, ChartConfiguration> {
  const text = dark ? "#d4d4d4" : "#475569";
  const grid = dark ? "rgba(163, 163, 163, 0.15)" : "rgba(100, 116, 139, 0.12)";
  const base = { responsive: true, maintainAspectRatio: false } as const;

  return {
    salesByDay: {
      type: "line",
      data: {
        labels: data.salesByDay.map((d) => d.date.slice(5)),
        datasets: [
          {
            label: "Sales",
            data: data.salesByDay.map((d) => d.total),
            borderColor: PALETTE[0],
            backgroundColor: "rgba(184, 134, 11, 0.15)",
            tension: 0.35,
            fill: true,
            pointRadius: 2,
          },
        ],
      },
      options: {
        ...base,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: text, maxTicksLimit: 10 }, grid: { color: grid } },
          y: { ticks: { color: text }, grid: { color: grid }, beginAtZero: true },
        },
      },
    },
    ordersByStatus: {
      type: "doughnut",
      data: {
        labels: data.ordersByStatus.map((d) => d.status),
        datasets: [{ data: data.ordersByStatus.map((d) => d.count), backgroundColor: PALETTE, borderWidth: 0 }],
      },
      options: {
        ...base,
        plugins: { legend: { position: "bottom", labels: { color: text, boxWidth: 12, padding: 12 } } },
      },
    },
    topProducts: {
      type: "bar",
      data: {
        labels: data.topProducts.map((p) => p.productName),
        datasets: [
          {
            label: "Revenue",
            data: data.topProducts.map((p) => p.totalRevenue),
            backgroundColor: PALETTE[1],
            borderRadius: 6,
          },
        ],
      },
      options: {
        ...base,
        indexAxis: "y",
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: text }, grid: { color: grid }, beginAtZero: true },
          y: { ticks: { color: text }, grid: { display: false } },
        },
      },
    },
    salesByCategory: {
      type: "bar",
      data: {
        labels: data.salesByCategory.map((c) => c.categoryName),
        datasets: [
          {
            label: "Revenue",
            data: data.salesByCategory.map((c) => c.totalRevenue),
            backgroundColor: PALETTE[2],
            borderRadius: 6,
          },
        ],
      },
      options: {
        ...base,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: text }, grid: { display: false } },
          y: { ticks: { color: text }, grid: { color: grid }, beginAtZero: true },
        },
      },
    },
  };
}

const CHARTS: { key: string; title: string }[] = [
  { key: "salesByDay", title: "Sales Over Time" },
  { key: "ordersByStatus", title: "Orders by Status" },
  { key: "topProducts", title: "Top Products by Revenue" },
  { key: "salesByCategory", title: "Sales by Category" },
];

const panelClass = "rounded-2xl border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900";

export function Dashboard() {
  const toast = useToast();
  const dark = useIsDark();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    let current = true;
    dashboardApi
      .get({ days: 30 })
      .then((res) => current && setData(res.data))
      .catch((err) => current && toast.error(errorMessage(err, "Failed to load dashboard data")));
    return () => {
      current = false;
    };
  }, [toast]);

  // New configs on theme change make every chart redraw with matching colours.
  const charts = useMemo(() => (data ? buildCharts(data, dark) : null), [data, dark]);

  const cards: { label: string; value: string | number; icon: LucideIcon }[] = data
    ? [
        { label: "Total Sales", value: formatCurrency(data.summary.totalSales), icon: DollarSign },
        { label: "Total Orders", value: data.summary.totalOrders, icon: ShoppingCart },
        { label: "Pending Orders", value: data.summary.pendingOrders, icon: Clock },
        { label: "Completed Orders", value: data.summary.completedOrders, icon: CheckCircle },
        { label: "Customers", value: data.summary.totalCustomers, icon: Users },
        { label: "Products", value: data.summary.totalProducts, icon: Package },
        { label: "Low Stock", value: data.summary.lowStockCount, icon: AlertTriangle },
        { label: "Today's Orders", value: data.summary.todayOrdersCount, icon: Calendar },
      ]
    : [];

  return (
    <>
      <PageHeader title="Dashboard" description="Store performance at a glance." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {data
          ? cards.map(({ label, value, icon: Icon }) => (
              <div key={label} className={`anim-fade-in ${panelClass}`}>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-50 text-gold-600 dark:bg-gold-950/60 dark:text-gold-300">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
              </div>
            ))
          : Array.from({ length: 8 }, (_, i) => <div key={i} className={`h-28 animate-pulse ${panelClass}`} />)}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {CHARTS.map(({ key, title }) => (
          <div key={key} className={panelClass}>
            <h2 className="text-sm font-semibold text-slate-700 dark:text-neutral-200">{title}</h2>
            <div className="relative mt-4 h-72">
              {charts ? (
                <ChartCanvas config={charts[key]} label={title} />
              ) : (
                <div className="h-full animate-pulse rounded-xl bg-slate-100 dark:bg-neutral-800" />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className={`mt-8 ${panelClass}`}>
        <h2 className="text-sm font-semibold text-slate-700 dark:text-neutral-200">Recent Orders</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-neutral-800 dark:text-neutral-400">
                {["Order ID", "Customer", "Total", "Payment", "Status", "Date"].map((h) => (
                  <th key={h} className="py-2 pr-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
              {data && data.recentOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-sm text-slate-400">
                    No recent orders
                  </td>
                </tr>
              )}
              {data?.recentOrders.map((order) => (
                <tr key={order.orderId}>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-500 dark:text-neutral-400">
                    {String(order.orderId).slice(-8)}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-700 dark:text-neutral-200">{order.customerName}</td>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">{formatCurrency(order.total)}</td>
                  <td className="py-2.5 pr-4">
                    <PaymentBadge status={order.paymentStatus} />
                  </td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="py-2.5 pr-4 text-slate-500 dark:text-neutral-400">{formatDate(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
