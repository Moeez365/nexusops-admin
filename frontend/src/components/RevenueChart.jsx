import { useMemo } from "react";
import PropTypes from "prop-types";
import { Chart } from "@tanstack/react-charts";
import { defineChart, areaY, lineY, dot, d3Curve } from "@tanstack/charts";
import { scalePoint } from "@tanstack/charts/scales/point";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { curveMonotoneX } from "d3-shape";
import tailwindConfig from "../../tailwind.config.js";

const colors = tailwindConfig.theme.extend.colors;

export default function RevenueChart({ points, monthly }) {
  const definition = useMemo(() => {
    const buckets = new Map();
    for (const point of points) {
      const key = monthly ? point.date.slice(0, 7) : point.date;
      buckets.set(key, (buckets.get(key) || 0) + (Number(point.revenue) || 0));
    }
    const data = [...buckets].sort(([first], [second]) => first.localeCompare(second)).map(([date, revenue]) => ({
      label: new Date(monthly ? `${date}-01T00:00:00Z` : `${date}T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        ...(monthly ? { year: "2-digit" } : { day: "numeric" }),
        timeZone: "UTC",
      }),
      revenue,
    }));
    const smooth = d3Curve(curveMonotoneX);
    const primary = colors.primary;
    const tickLabels = data
      .filter((_, index) => monthly || data.length <= 7 || index % 3 === 0 || index === data.length - 1)
      .map((point) => point.label);
    return defineChart({
      data,
      theme: {
        foreground: colors.outline,
        grid: colors["outline-variant"],
        muted: colors["on-surface-variant"],
      },
      margin: { top: 18, right: 18, bottom: 28, left: 60 },
      scales: {
        x: {
          scale: scalePoint().domain(data.map((point) => point.label)),
          grid: false,
          axis: {
            ticks: { values: tickLabels },
            tickLabels: {
              rotate: 0,
              thin: { minGap: 12, priority: "ends" },
              anchor: ({ index }) => index === 0 ? "start" : index === tickLabels.length - 1 ? "end" : "middle",
            },
          },
        },
        y: {
          scale: scaleLinear().domain([0, Math.ceil(Math.max(10, ...data.map((point) => point.revenue)) * 1.2)]).nice(),
          grid: true,
        },
      },
      marks: [
        areaY(data, { x: (point) => point.label, y: (point) => point.revenue, fill: primary, fillOpacity: 0.14, curve: smooth }),
        lineY(data, { x: (point) => point.label, y: (point) => point.revenue, stroke: primary, strokeWidth: 2.5, curve: smooth }),
        dot(data, { x: (point) => point.label, y: (point) => point.revenue, r: data.length > 20 ? 3.5 : 4, fill: colors["surface-container-lowest"], stroke: primary, strokeWidth: 2.5 }),
      ],
    });
  }, [points, monthly]);

  if (!points.length) {
    return <p className="flex h-[280px] items-center justify-center text-on-surface-variant">No revenue data available for this period.</p>;
  }

  return <Chart definition={definition} ariaLabel="Revenue over time in dollars" height={280} className="w-full" />;
}

RevenueChart.propTypes = {
  points: PropTypes.arrayOf(PropTypes.shape({
    date: PropTypes.string.isRequired,
    revenue: PropTypes.number.isRequired,
  })).isRequired,
  monthly: PropTypes.bool.isRequired,
};
