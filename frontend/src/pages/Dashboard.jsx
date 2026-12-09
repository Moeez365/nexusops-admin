import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import PageHeader from "../components/PageHeader";
import { StatusBadge } from "../components/common";
import { useDashboard } from "../hooks";

// ── Shared card shell ────────────────────────────────────────────────────────
const card =
  "rounded-2xl border border-outline-variant/60 bg-surface-container/70 p-6 shadow-[0_16px_45px_rgba(50,35,75,0.08)] backdrop-blur-xl";

// ── Helpers ──────────────────────────────────────────────────────────────────
/** Map a friendly range label to the API range key */
const RANGE_OPTIONS = [
  { label: "7 days", key: "7D" },
  { label: "30 days", key: "30D" },
  { label: "12 months", key: "12M" },
];

/** Stat card shown in the KPI summary row */
function StatCard({ label, value, sub, icon }) {
  return (
    <article className={`${card} flex flex-col gap-4`}>
      <div className="flex items-start justify-between">
        <span className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
          {label}
        </span>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
          <span className="material-symbols-outlined text-[18px]">{icon}</span>
        </div>
      </div>
      <div>
        <p className="text-2xl font-semibold tracking-tight text-on-surface tabular-nums">
          {value}
        </p>
        {sub && (
          <p className="mt-1 font-label-mono text-[11px] text-on-surface-variant">
            {sub}
          </p>
        )}
      </div>
    </article>
  );
}

StatCard.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  sub: PropTypes.string,
  icon: PropTypes.string.isRequired,
};

// ── Skeleton loader row ───────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <td key={i} className="px-4 py-4">
          <div className="h-3 w-3/4 rounded-full bg-surface-container-high" />
        </td>
      ))}
    </tr>
  );
}

// ── Main Dashboard Page ───────────────────────────────────────────────────────
function Dashboard() {
  const {
    activeRange,
    setActiveRange,
    analytics,
    recentOrders,
    isLoading,
  } = useDashboard("7 days");

  /* ── Derived KPI values ── */
  const fmtCurrency = (n) =>
    typeof n === "number"
      ? `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : "$0.00";

  const fmtInt = (n) =>
    typeof n === "number" ? n.toLocaleString() : "0";

  const kpis = [
    {
      label: "Total revenue",
      value: fmtCurrency(analytics?.revenue),
      sub: `${fmtInt(analytics?.totalOrders)} orders`,
      icon: "payments",
    },
    {
      label: "Orders",
      value: fmtInt(analytics?.totalOrders),
      sub: `${fmtInt(analytics?.sales)} units sold`,
      icon: "shopping_bag",
    },
    {
      label: "Customers",
      value: fmtInt(analytics?.newCustomers),
      sub: "new this period",
      icon: "group",
    },
    {
      label: "Avg. order",
      value: fmtCurrency(analytics?.averageOrderValue),
      sub: "per transaction",
      icon: "monitoring",
    },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        buttonLabel="Create Order"
        buttonIcon="add"
        buttonTo="/admin/orders/create-order"
        secondaryButtonLabel="Add Product"
        secondaryButtonIcon="add_shopping_cart"
        secondaryButtonTo="/admin/inventory/add-product"
      />

      <main className="min-h-screen bg-background pb-24 text-on-surface md:pb-12">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 md:px-8 md:py-8">

          {/* ── Page heading + range selector ── */}
          <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-label-mono text-[10px] uppercase tracking-[0.2em] text-primary">
                Overview
              </p>
              <h1 className="mt-1 font-headline-lg text-2xl tracking-tight text-on-surface md:text-headline-lg">
                Today&apos;s store
              </h1>
            </div>

            {/* Range pills */}
            <div className="inline-flex items-center rounded-xl border border-outline-variant/60 bg-surface-container/70 p-1 backdrop-blur-xl">
              {RANGE_OPTIONS.map(({ label }) => {
                const active = activeRange === label;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActiveRange(label)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 font-label-mono text-[10px] uppercase tracking-widest transition-all ${
                      active
                        ? "bg-primary text-on-primary shadow-[0_4px_12px_rgba(109,59,215,0.22)]"
                        : "text-on-surface-variant hover:bg-primary/5 hover:text-primary"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* ── KPI stat row ── */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className={`${card} animate-pulse flex flex-col gap-4`}
                  >
                    <div className="h-3 w-24 rounded-full bg-surface-container-high" />
                    <div className="h-7 w-32 rounded-lg bg-surface-container-high" />
                    <div className="h-2.5 w-16 rounded-full bg-surface-container-high" />
                  </div>
                ))
              : kpis.map((k) => <StatCard key={k.label} {...k} />)}
          </section>

          {/* ── Recent orders table ── */}
          <section className={card}>
            <div className="flex items-center justify-between border-b border-outline-variant/40 pb-4">
              <div>
                <h2 className="font-title-md text-lg font-semibold text-on-surface">
                  Recent orders
                </h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Last 6 transactions
                </p>
              </div>
              <Link
                to="/admin/orders"
                className="font-label-mono text-[10px] uppercase tracking-wider text-primary hover:underline"
              >
                View all
              </Link>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[560px]">
                <thead>
                  <tr className="font-label-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                    <th className="px-4 py-3 bg-surface-container-low rounded-tl-xl">Order</th>
                    <th className="px-4 py-3 bg-surface-container-low">Customer</th>
                    <th className="px-4 py-3 bg-surface-container-low">Product</th>
                    <th className="px-4 py-3 bg-surface-container-low">Date</th>
                    <th className="px-4 py-3 bg-surface-container-low text-right">Amount</th>
                    <th className="px-4 py-3 bg-surface-container-low text-right rounded-tr-xl">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {isLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <SkeletonRow key={i} />
                    ))
                  ) : recentOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center"
                      >
                        <span className="material-symbols-outlined text-[32px] text-outline">
                          receipt_long
                        </span>
                        <p className="mt-2 text-sm font-medium text-on-surface">
                          No orders yet
                        </p>
                        <p className="mt-1 text-xs text-on-surface-variant font-label-mono">
                          Orders will appear here once placed.
                        </p>
                        <Link
                          to="/admin/orders/create-order"
                          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-label-mono text-xs uppercase font-semibold text-on-primary shadow-sm hover:bg-primary/90"
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            add
                          </span>
                          Create order
                        </Link>
                      </td>
                    </tr>
                  ) : (
                    recentOrders.map((o) => (
                      <tr
                        key={o.id}
                        className="hover:bg-primary/5 transition-colors"
                      >
                        <td className="px-4 py-3.5 font-label-mono text-xs font-semibold text-primary">
                          <Link to="/admin/orders" className="hover:underline">
                            {o.id}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-on-surface">
                          {o.customer}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-on-surface-variant">
                          {o.product}
                        </td>
                        <td className="px-4 py-3.5 font-label-mono text-xs text-on-surface-variant">
                          {o.date}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-on-surface tabular-nums">
                          {o.amount}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <StatusBadge status={o.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── Quick-links row ── */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Products", icon: "inventory_2", to: "/admin/inventory" },
              { label: "Orders", icon: "shopping_cart", to: "/admin/orders" },
              { label: "Customers", icon: "group", to: "/admin/customers" },
              { label: "Analytics", icon: "insights", to: "/admin/analytics" },
            ].map(({ label, icon, to }) => (
              <Link
                key={label}
                to={to}
                className="flex items-center gap-3 rounded-xl border border-outline-variant/50 bg-surface-container/60 px-4 py-3.5 text-sm font-medium text-on-surface transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary backdrop-blur-xl"
              >
                <span className="material-symbols-outlined text-[20px] text-primary">
                  {icon}
                </span>
                {label}
              </Link>
            ))}
          </section>

        </div>
      </main>
    </>
  );
}

export default Dashboard;
