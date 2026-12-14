
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export default function MonthlyFinanceChart({ data = [] }) {
  const formatCurrency = (value) =>
    `₹${Number(value).toLocaleString("en-IN")}`;

  return (
    <div className="h-80 w-full">
      {data.length === 0 ? (
        <div className="flex h-full items-center justify-center text-sm text-slate-500">
          No monthly transaction data available yet.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
            barGap={8}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#263449"
              vertical={false}
            />

            <XAxis
              dataKey="month"
              stroke="#64748b"
              tick={{ fill: "#94a3b8", fontSize: 12 }}
              axisLine={{ stroke: "#334155" }}
              tickLine={false}
            />

            <YAxis
              stroke="#64748b"
              tick={{ fill: "#94a3b8", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={formatCurrency}
            />

            <Tooltip
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
              contentStyle={{
                backgroundColor: "#0d1527",
                border: "1px solid #334155",
                borderRadius: "12px",
                color: "#ffffff",
                padding: "12px",
              }}
              labelStyle={{
                color: "#ffffff",
                marginBottom: "8px",
              }}
              formatter={(value, name) => [
                formatCurrency(value),
                name,
              ]}
            />

            <Legend
              wrapperStyle={{
                color: "#cbd5e1",
                fontSize: "13px",
                paddingTop: "12px",
              }}
            />

            <Bar
              dataKey="expenses"
              name="Expenses"
              fill="#f87171"
              radius={[5, 5, 0, 0]}
              maxBarSize={55}
            />

            <Bar
              dataKey="income"
              name="Income"
              fill="#34d399"
              radius={[5, 5, 0, 0]}
              maxBarSize={55}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
