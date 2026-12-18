import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import RevenueChart from "../components/RevenueChart";
import CustomerMap from "../components/CustomerMap";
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


// ── Main Dashboard Page ───────────────────────────────────────────────────────
function Dashboard() {
  const {
    activeRange,
    setActiveRange,
    analytics,
    errorMessage,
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
      <main className="min-h-screen bg-background pb-24 text-on-surface md:pb-12">
        <div className="mx-auto max-width space-y-8 px-4 py-6 md:px-8 md:py-8">

          {/* ── Page heading + range selector ── */}
          <section className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
            <div>
              <p className="font-label-mono text-[10px] uppercase tracking-[0.2em] text-primary">
                Overview
              </p>
              <h1 className="mt-1 font-headline-lg text-2xl tracking-tight text-on-surface md:text-headline-lg">
                Today&apos;s store
              </h1>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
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

          <section className={card}>
            <h2 className="font-title-md text-xl font-semibold">Revenue</h2>
            <p className="mt-1 text-body-base text-on-surface-variant">Revenue over the last {activeRange}</p>
            <div className="mt-6">
              {isLoading ? (
                <div role="status" className="flex h-[280px] animate-pulse items-center justify-center rounded-xl bg-surface-container-high">Loading revenue...</div>
              ) : errorMessage ? (
                <p role="alert" className="flex h-[280px] items-center justify-center text-error">{errorMessage}</p>
              ) : (
                <RevenueChart points={analytics?.revenueTrend ?? []} monthly={activeRange === "12 months"} />
              )}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-outline-variant/30 pt-3">
              <span className="font-label-mono text-[11px] uppercase tracking-widest text-on-surface-variant">
                {activeRange === "12 months" ? "Month" : "Date"} (UTC)
              </span>
              <span className="flex items-center gap-2 font-label-mono text-xs">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                Revenue ($)
              </span>
            </div>
          </section>

          {/* ── Quick-links row ── */}
          <CustomerMap range={activeRange} />

          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Products", icon: "inventory_2", to: "/admin/products" },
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
