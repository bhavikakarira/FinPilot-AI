
import { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Percent,
  RefreshCw,
  CalendarDays,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

import {
  getFinancialSummary,
  getMonthlyAnalytics,
  getExpenseCategoryAnalytics,
} from "../services/analyticsService";

const GRID_COLOR = "#334155";
const TEXT_COLOR = "#94a3b8";

const COLORS = [
  "#06b6d4",
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#f97316",
  "#6366f1",
  "#14b8a6",
];

const DATE_RANGES = [
  { value: "this_month", label: "This Month" },
  { value: "last_3_months", label: "Last 3 Months" },
  { value: "last_6_months", label: "Last 6 Months" },
  { value: "this_year", label: "This Year" },
  { value: "all_time", label: "All Time" },
];

const tooltipStyle = {
  backgroundColor: "#0b1120",
  border: "1px solid #334155",
  borderRadius: "12px",
  color: "#f8fafc",
  padding: "10px 14px",
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatMonth = (month) => {
  if (!month) return "";

  const [year, monthNumber] = month.split("-");

  return new Date(
    Number(year),
    Number(monthNumber) - 1
  ).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });
};

// Convert YYYY-MM into a comparable month index.
const getMonthIndex = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return year * 12 + monthNumber - 1;
};

// Filter monthly analytics according to the selected date range.
const filterMonthlyData = (data, range) => {
  const now = new Date();
  const currentMonthIndex =
    now.getFullYear() * 12 + now.getMonth();

  if (range === "all_time") {
    return data;
  }

  return data.filter((item) => {
    const itemMonthIndex = getMonthIndex(item.month);

    if (range === "this_month") {
      return itemMonthIndex === currentMonthIndex;
    }

    if (range === "last_3_months") {
      return (
        itemMonthIndex >= currentMonthIndex - 2 &&
        itemMonthIndex <= currentMonthIndex
      );
    }

    if (range === "last_6_months") {
      return (
        itemMonthIndex >= currentMonthIndex - 5 &&
        itemMonthIndex <= currentMonthIndex
      );
    }

    if (range === "this_year") {
      return (
        Number(item.month.split("-")[0]) === now.getFullYear()
      );
    }

    return true;
  });
};

function SummaryCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 transition hover:border-slate-600">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h2 className="mt-5 text-2xl font-bold text-white">
        {value}
      </h2>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
      <div className="mb-5">
        <h3 className="text-lg font-semibold text-white">
          {title}
        </h3>

        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">
            {subtitle}
          </p>
        )}
      </div>

      {children}
    </div>
  );
}

function ChartEmptyState({ children }) {
  return (
    <div className="flex h-[300px] items-center justify-center text-center text-sm text-slate-400">
      {children}
    </div>
  );
}

export default function Analytics() {
  const [summary, setSummary] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [dateRange, setDateRange] = useState("all_time");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        summaryResult,
        monthlyResult,
        categoryResult,
      ] = await Promise.all([
        getFinancialSummary(),
        getMonthlyAnalytics(),
        getExpenseCategoryAnalytics(),
      ]);

      setSummary(summaryResult);
      setMonthlyData(monthlyResult.monthly_data || []);
      setCategoryData(categoryResult.categories || []);
    } catch (err) {
      console.error("Analytics loading failed:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load analytics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    const loadAnalytics = async () => {
      try {
        const [
          summaryResult,
          monthlyResult,
          categoryResult,
        ] = await Promise.all([
          getFinancialSummary(),
          getMonthlyAnalytics(),
          getExpenseCategoryAnalytics(),
        ]);

        if (isActive) {
          setSummary(summaryResult);
          setMonthlyData(monthlyResult.monthly_data || []);
          setCategoryData(categoryResult.categories || []);
          setError("");
        }
      } catch (err) {
        if (!isActive) return;

        console.error("Analytics loading failed:", err);
        setError(
          err.response?.data?.detail ||
            "Unable to load analytics. Please try again."
        );
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadAnalytics();

    return () => {
      isActive = false;
    };
  }, []);

  // Apply the selected date range to monthly analytics.
  const filteredMonthlyData = filterMonthlyData(
    monthlyData,
    dateRange
  );

  const chartData = filteredMonthlyData.map((item) => ({
    ...item,
    monthLabel: formatMonth(item.month),
  }));

  // Calculate summary values from the filtered monthly data.
  const filteredIncome = filteredMonthlyData.reduce(
    (total, item) => total + Number(item.income || 0),
    0
  );

  const filteredExpenses = filteredMonthlyData.reduce(
    (total, item) => total + Number(item.expenses || 0),
    0
  );

  const filteredCashFlow = filteredIncome - filteredExpenses;

  const filteredSavingsRate =
    filteredIncome > 0
      ? (filteredCashFlow / filteredIncome) * 100
      : 0;

  const displayedSummary =
    dateRange === "all_time"
      ? summary
      : {
          total_income: filteredIncome,
          total_expenses: filteredExpenses,
          net_cash_flow: filteredCashFlow,
          savings_rate: filteredSavingsRate,
        };

  const totalExpensesByCategory = categoryData.reduce(
    (total, item) =>
      total + Number(item.total_amount || 0),
    0
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            className="mx-auto animate-spin text-cyan-400"
            size={32}
          />

          <p className="mt-4 text-slate-400">
            Loading your analytics...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6">
        <p className="text-red-400">{error}</p>

        <button
          onClick={fetchAnalytics}
          className="mt-4 rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Financial Analytics
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Understand your income, spending, and cash flow.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition hover:border-cyan-500 hover:text-cyan-400"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
            <CalendarDays size={20} />
          </div>

          <div>
            <p className="font-medium text-white">
              Date Range
            </p>

            <p className="text-xs text-slate-500">
              Filter your financial summary and monthly charts.
            </p>
          </div>
        </div>

        <select
          value={dateRange}
          onChange={(event) => setDateRange(event.target.value)}
          className="min-w-[180px] rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
        >
          {DATE_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </select>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Income"
          value={formatCurrency(displayedSummary?.total_income)}
          icon={Wallet}
          color="bg-emerald-500/10 text-emerald-400"
        />

        <SummaryCard
          title="Total Expenses"
          value={formatCurrency(displayedSummary?.total_expenses)}
          icon={TrendingDown}
          color="bg-rose-500/10 text-rose-400"
        />

        <SummaryCard
          title="Net Cash Flow"
          value={formatCurrency(displayedSummary?.net_cash_flow)}
          icon={TrendingUp}
          color="bg-cyan-500/10 text-cyan-400"
        />

        <SummaryCard
          title="Savings Rate"
          value={`${Number(
            displayedSummary?.savings_rate || 0
          ).toFixed(2)}%`}
          icon={Percent}
          color="bg-violet-500/10 text-violet-400"
        />
      </div>

      {/* Monthly Income vs Expenses */}
      <ChartCard title="Monthly Income vs Expenses">
        {chartData.length === 0 ? (
          <ChartEmptyState>
            No transaction data available for this date range.
          </ChartEmptyState>
        ) : (
          <div className="rounded-xl bg-[#0b1120] p-2">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={chartData}
                margin={{
                  top: 15,
                  right: 20,
                  left: 10,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={GRID_COLOR}
                  vertical={false}
                />

                <XAxis
                  dataKey="monthLabel"
                  stroke={TEXT_COLOR}
                  tick={{ fill: TEXT_COLOR, fontSize: 12 }}
                  axisLine={{ stroke: GRID_COLOR }}
                  tickLine={false}
                />

                <YAxis
                  stroke={TEXT_COLOR}
                  tick={{ fill: TEXT_COLOR, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `₹${value}`}
                />

                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "#334155", opacity: 0.2 }}
                />

                <Legend
                  wrapperStyle={{
                    color: TEXT_COLOR,
                    fontSize: "13px",
                    paddingTop: "12px",
                  }}
                />

                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#10b981"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={65}
                />

                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#f43f5e"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={65}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* Monthly Cash Flow */}
      <ChartCard title="Monthly Cash Flow Trend">
        {chartData.length === 0 ? (
          <ChartEmptyState>
            No cash flow data available for this date range.
          </ChartEmptyState>
        ) : (
          <div className="rounded-xl bg-[#0b1120] p-2">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={chartData}
                margin={{
                  top: 15,
                  right: 20,
                  left: 10,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={GRID_COLOR}
                  vertical={false}
                />

                <XAxis
                  dataKey="monthLabel"
                  stroke={TEXT_COLOR}
                  tick={{ fill: TEXT_COLOR, fontSize: 12 }}
                  axisLine={{ stroke: GRID_COLOR }}
                  tickLine={false}
                />

                <YAxis
                  stroke={TEXT_COLOR}
                  tick={{ fill: TEXT_COLOR, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `₹${value}`}
                />

                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={tooltipStyle}
                />

                <Line
                  type="monotone"
                  dataKey="net_cash_flow"
                  name="Net Cash Flow"
                  stroke="#06b6d4"
                  strokeWidth={3}
                  dot={{
                    fill: "#06b6d4",
                    stroke: "#0b1120",
                    strokeWidth: 2,
                    r: 5,
                  }}
                  activeDot={{
                    r: 7,
                    fill: "#06b6d4",
                    stroke: "#ffffff",
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      {/* Expense Analytics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Expense Pie Chart */}
        <ChartCard
          title="Expense Breakdown by Category"
          subtitle="All-time category totals — not affected by the date filter."
        >
          {categoryData.length === 0 ? (
            <ChartEmptyState>
              No expense categories available yet.
            </ChartEmptyState>
          ) : (
            <>
              <div className="rounded-xl bg-[#0b1120] p-2">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="total_amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={105}
                      innerRadius={55}
                      paddingAngle={3}
                      label={({ percent }) =>
                        `${(percent * 100).toFixed(0)}%`
                      }
                      labelLine={{ stroke: TEXT_COLOR }}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={`${entry.category}-${index}`}
                          fill={COLORS[index % COLORS.length]}
                          stroke="#0b1120"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                      contentStyle={tooltipStyle}
                    />

                    <Legend
                      wrapperStyle={{
                        color: TEXT_COLOR,
                        fontSize: "13px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-4 text-center text-sm text-slate-400">
                Total all-time expenses:{" "}
                <span className="font-semibold text-white">
                  {formatCurrency(totalExpensesByCategory)}
                </span>
              </p>
            </>
          )}
        </ChartCard>

        {/* Category-wise Spending */}
        <ChartCard
          title="Category-wise Spending"
          subtitle="All-time category totals — not affected by the date filter."
        >
          {categoryData.length === 0 ? (
            <ChartEmptyState>
              No spending data available yet.
            </ChartEmptyState>
          ) : (
            <div className="space-y-5">
              {categoryData.map((item, index) => {
                const amount = Number(item.total_amount || 0);

                const percentage =
                  totalExpensesByCategory > 0
                    ? (amount / totalExpensesByCategory) * 100
                    : 0;

                return (
                  <div key={`${item.category}-${index}`}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-300">
                        {item.category}
                      </span>

                      <span className="text-sm font-semibold text-white">
                        {formatCurrency(amount)}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-700">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor:
                            COLORS[index % COLORS.length],
                        }}
                      />
                    </div>

                    <p className="mt-1 text-right text-xs text-slate-500">
                      {percentage.toFixed(1)}% of all-time expenses
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
