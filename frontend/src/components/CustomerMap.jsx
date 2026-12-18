import { useState } from "react";
import PropTypes from "prop-types";
import useCustomerGeography from "../hooks/useCustomerGeography";
import worldMap from "../constants/worldMap.json";

const mappedCodes = new Set(worldMap.map((country) => country.code));

function CustomerMapContent({ data }) {
  const [selectedCode, setSelectedCode] = useState(null);
  const { countries, total, unknown } = data;
  const selected = countries.find((country) => country.code === selectedCode) || countries[0];
  const byCode = new Map(countries.map((country) => [country.code, country]));
  const highestCount = countries[0]?.count || 1;
  const unmapped = countries.filter((country) => !mappedCodes.has(country.code))
    .reduce((sum, country) => sum + country.count, 0);

  return (
    <>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(240px,1fr)]">
        <div className="min-w-0 rounded-xl border border-outline-variant/40 bg-surface-container-lowest/60 p-3 sm:p-5">
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-2" aria-live="polite">
            <div>
              <p className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">{selected ? "Selected country" : "Customer locations"}</p>
              <p className="mt-1 font-semibold">{selected?.name || "No countries to display"}</p>
            </div>
            {selected && <p className="text-sm font-semibold text-primary tabular-nums">{selected.count.toLocaleString()} customers · {selected.share}%</p>}
          </div>
          <svg viewBox="0 0 720 330" className="mt-4 block w-full" role="group" aria-label="World map of new customers by country. Darker countries have more customers.">
            {worldMap.map((country) => {
              const stats = byCode.get(country.code);
              const active = selected?.code === country.code;
              return (
                <path
                  key={country.name}
                  d={country.path}
                  className={stats ? "cursor-pointer fill-primary stroke-surface-container-lowest outline-none focus:stroke-on-surface" : "fill-surface-container-high stroke-surface-container-lowest"}
                  fillOpacity={stats ? 0.25 + 0.75 * stats.count / highestCount : 1}
                  strokeWidth={active ? 2 : 0.6}
                  role={stats ? "button" : undefined}
                  tabIndex={stats ? 0 : undefined}
                  aria-label={stats ? `${stats.name}: ${stats.count} customers, ${stats.share}%` : undefined}
                  aria-pressed={stats ? active : undefined}
                  onClick={stats ? () => setSelectedCode(country.code) : undefined}
                  onKeyDown={stats ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedCode(country.code);
                    }
                  } : undefined}
                >
                  <title>{country.name}: {stats?.count || 0} customers</title>
                </path>
              );
            })}
          </svg>
          <div className="flex flex-wrap items-center justify-center gap-2 font-label-mono text-[10px] text-on-surface-variant">
            <span className="mr-2 inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-surface-container-high" />No customers</span>
            <span>Fewer</span>
            {[0.25, 0.5, 0.75, 1].map((opacity) => <span key={opacity} className="h-2.5 w-4 rounded-sm bg-primary sm:w-6" style={{ opacity }} />)}
            <span>More</span>
          </div>
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3 font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
            <span>Top countries</span><span>Customers / share</span>
          </div>
          {countries.length ? (
            <ol className="mt-2 max-h-80 space-y-1 overflow-y-auto">
              {countries.map((country, index) => (
                <li key={country.code}>
                  <button type="button" aria-pressed={selected?.code === country.code} onClick={() => setSelectedCode(country.code)} className={`w-full cursor-pointer rounded-lg px-3 py-3 text-left transition-colors hover:bg-primary/5 focus-visible:outline-primary ${selected?.code === country.code ? "bg-primary/5" : ""}`}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate"><span className="mr-2 text-xs text-outline">{index + 1}.</span>{country.name}</span>
                      <span className="shrink-0 font-label-mono text-xs tabular-nums">{country.count.toLocaleString()} <span className="text-on-surface-variant">/ {country.share}%</span></span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                      <div className="h-full rounded-full bg-primary/70" style={{ width: `${country.count / highestCount * 100}%` }} />
                    </div>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-12 text-center text-sm text-on-surface-variant">{total ? "These customers do not have a recognized country yet." : "No new customers in this period."}</p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-outline-variant/30 pt-3 text-xs text-on-surface-variant">
        <p>Based on customer addresses and profile locations. {unknown.toLocaleString()} unknown location{unknown === 1 ? "" : "s"}.</p>
        <p>{unmapped > 0 ? `${unmapped} ${unmapped === 1 ? "customer" : "customers"} in countries not shown at this map scale. ` : ""}Map: Natural Earth</p>
      </div>
    </>
  );
}

CustomerMapContent.propTypes = {
  data: PropTypes.shape({
    total: PropTypes.number.isRequired,
    unknown: PropTypes.number.isRequired,
    countries: PropTypes.arrayOf(PropTypes.shape({
      code: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      count: PropTypes.number.isRequired,
      share: PropTypes.number.isRequired,
    })).isRequired,
  }).isRequired,
};

export default function CustomerMap({ range }) {
  const { data, loading, error, retry } = useCustomerGeography(range);

  return (
    <section aria-label="Customer geography" className="rounded-2xl border border-outline-variant/60 bg-surface-container/70 p-6 shadow-[0_16px_45px_rgba(50,35,75,0.08)] backdrop-blur-xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-label-mono text-[10px] uppercase tracking-[0.2em] text-primary">Your audience</p>
          <h2 className="mt-1 font-title-md text-xl font-semibold">Where customers come from</h2>
          <p className="mt-1 text-body-base text-on-surface-variant">New customers in the last {range}, by country (UTC).</p>
        </div>
        {data && (
          <div className="rounded-xl bg-primary-container/70 px-4 py-2 text-right">
            <p className="text-xl font-semibold text-primary tabular-nums">{data.total.toLocaleString()}</p>
            <p className="font-label-mono text-[10px] uppercase tracking-wider text-on-surface-variant">New customers</p>
          </div>
        )}
      </div>
      {loading ? (
        <div role="status" className="mt-6 flex h-72 animate-pulse items-center justify-center rounded-xl bg-surface-container-high text-on-surface-variant">Loading customer locations...</div>
      ) : error ? (
        <div role="alert" className="py-16 text-center">
          <p className="text-error">{error}</p>
          <button type="button" onClick={retry} className="mt-4 cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm text-on-primary">Try again</button>
        </div>
      ) : data ? <CustomerMapContent key={range} data={data} /> : null}
    </section>
  );
}

CustomerMap.propTypes = { range: PropTypes.string.isRequired };
