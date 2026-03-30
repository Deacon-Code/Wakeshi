import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { metricFormat } from "../utils/format";

const CustomTooltip = ({ active, payload, label, metric }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "var(--surface-2)",
      border: "1px solid var(--border-hi)",
      borderRadius: "var(--radius)",
      padding: "0.6rem 0.875rem",
      fontFamily: "var(--font-mono)",
      fontSize: "0.75rem",
    }}>
      <div style={{ color: "var(--text-2)", marginBottom: "0.25rem" }}>Fall {label}</div>
      <div style={{ color: "var(--gold)" }}>{metricFormat(metric, payload[0].value)}</div>
    </div>
  );
};

export default function TrendChart({ data, metric, forecastYear, forecastValue }) {
  // Merge forecast point as a dotted entry
  const chartData = [...data];
  if (forecastYear && forecastValue != null) {
    chartData.push({ year: forecastYear, value: forecastValue, isForecast: true });
  }

  const allValues = chartData.map((d) => d.value).filter(Boolean);
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const pad = (maxVal - minVal) * 0.15 || 1;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="year"
          tick={{ fill: "var(--text-3)", fontSize: 11, fontFamily: "var(--font-mono)" }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis
          domain={[minVal - pad, maxVal + pad]}
          tick={{ fill: "var(--text-3)", fontSize: 11, fontFamily: "var(--font-mono)" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => metricFormat(metric, v)}
          width={60}
        />
        <Tooltip content={<CustomTooltip metric={metric} />} />

        {forecastYear && (
          <ReferenceLine
            x={forecastYear}
            stroke="var(--gold-dim)"
            strokeDasharray="4 4"
            label={{
              value: "FORECAST",
              fill: "var(--gold-dim)",
              fontSize: 9,
              fontFamily: "var(--font-mono)",
            }}
          />
        )}

        <Line
          type="monotone"
          dataKey="value"
          stroke="var(--gold)"
          strokeWidth={2}
          dot={(props) => {
            const { cx, cy, payload } = props;
            if (payload.isForecast) {
              return (
                <circle
                  key={`dot-${cx}-${cy}`}
                  cx={cx} cy={cy} r={5}
                  fill="var(--black)"
                  stroke="var(--gold)"
                  strokeWidth={2}
                  strokeDasharray="3 2"
                />
              );
            }
            return <circle key={`dot-${cx}-${cy}`} cx={cx} cy={cy} r={3} fill="var(--gold)" stroke="none" />;
          }}
          activeDot={{ r: 5, fill: "var(--gold-bright)", stroke: "none" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
