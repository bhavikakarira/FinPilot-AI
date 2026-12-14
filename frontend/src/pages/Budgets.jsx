
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Wallet,
  TrendingUp,
  AlertTriangle,
  CircleDollarSign,
} from "lucide-react";

import {
  getBudgets,
  createBudget,
  getBudgetStatus,
  getBudgetAlerts,
} from "../services/budgetService";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(amount || 0));

// Calculate once when this module loads, not during component rendering.
const getCurrentMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

const CURRENT_MONTH = getCurrentMonth();

export default function Budgets() {
  const navigate = useNavigate();

  const [budgets, setBudgets] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    category: "",
    monthly_limit: "",
    month: `${CURRENT_MONTH}-01`,
  });

  const fetchBudgetData = useCallback(async () => {
    try {
      const [budgetData, statusData, alertData] = await Promise.all([
        getBudgets(),
        getBudgetStatus(`${CURRENT_MONTH}-01`),
        getBudgetAlerts(`${CURRENT_MONTH}-01`),
      ]);

      const updatedBudgets = budgetData.map((budget) => {
        const status = (statusData.budgets || []).find(
          (item) =>
            item.category === budget.category &&
            item.month?.slice(0, 7) === budget.month?.slice(0, 7)
        );

        return {
          ...budget,
          spent: status?.spent ?? 0,
          remaining:
            status?.remaining ?? Number(budget.monthly_limit),
          utilization_percentage:
            status?.utilization_percentage ?? 0,
          spending_status:
            status?.status ?? "Within budget",
        };
      });

      setBudgets(updatedBudgets);
      setAlerts(alertData.alerts || []);
      setError("");
    } catch (err) {
      console.error("Failed to fetch budget data:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load budget information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    const loadBudgetData = async () => {
      try {
        const [budgetData, statusData, alertData] = await Promise.all([
          getBudgets(),
          getBudgetStatus(`${CURRENT_MONTH}-01`),
          getBudgetAlerts(`${CURRENT_MONTH}-01`),
        ]);

        const updatedBudgets = budgetData.map((budget) => {
          const status = (statusData.budgets || []).find(
            (item) =>
              item.category === budget.category &&
              item.month?.slice(0, 7) === budget.month?.slice(0, 7)
          );

          return {
            ...budget,
            spent: status?.spent ?? 0,
            remaining: status?.remaining ?? Number(budget.monthly_limit),
            utilization_percentage: status?.utilization_percentage ?? 0,
            spending_status: status?.status ?? "Within budget",
          };
        });

        if (isActive) {
          setBudgets(updatedBudgets);
          setAlerts(alertData.alerts || []);
          setError("");
        }
      } catch (err) {
        if (!isActive) return;

        console.error("Failed to fetch budget data:", err);
        setError(
          err.response?.data?.detail ||
            "Unable to load budget information."
        );
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadBudgetData();

    return () => {
      isActive = false;
    };
  }, []);

  const currentBudgets = budgets.filter(
    (budget) => budget.month?.slice(0, 7) === CURRENT_MONTH
  );

  const totalBudget = currentBudgets.reduce(
    (sum, budget) => sum + Number(budget.monthly_limit),
    0
  );

  const totalSpent = currentBudgets.reduce(
    (sum, budget) => sum + Number(budget.spent || 0),
    0
  );

  const totalRemaining = totalBudget - totalSpent;

  const handleCreateBudget = async (e) => {
    e.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      await createBudget({
        category: formData.category.trim(),
        monthly_limit: Number(formData.monthly_limit),
        month: formData.month,
      });

      setShowForm(false);
      setFormData({
        category: "",
        monthly_limit: "",
        month: `${CURRENT_MONTH}-01`,
      });

      await fetchBudgetData();
    } catch (err) {
      console.error("Failed to create budget:", err);
      setFormError(
        err.response?.data?.detail || "Unable to create budget."
      );
    } finally {
      setSaving(false);
    }
  };

  const getProgressColor = (percentage) => {
    if (percentage >= 100) return "bg-red-400";
    if (percentage >= 80) return "bg-amber-400";
    return "bg-emerald-400";
  };

  return (
    <div className="min-h-screen bg-[#0b1120] p-5 text-slate-100 md:p-8">
      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate("/")}
            className="mb-4 flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <h1 className="text-2xl font-bold md:text-3xl">
            Budgets
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Plan your spending and stay within your financial limits.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError("");
            setShowForm(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300"
        >
          <Plus size={18} />
          Create Budget
        </button>
      </header>

      {/* Summary Cards */}
      <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Budget"
          amount={formatCurrency(totalBudget)}
          icon={Wallet}
          color="text-blue-400"
        />

        <SummaryCard
          title="Total Spent"
          amount={formatCurrency(totalSpent)}
          icon={TrendingUp}
          color="text-red-400"
        />

        <SummaryCard
          title="Remaining Budget"
          amount={formatCurrency(totalRemaining)}
          icon={CircleDollarSign}
          color="text-emerald-400"
        />
      </section>

      {/* Alerts */}
      {alerts.length > 0 && (
        <section className="mb-8 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="text-amber-400" size={20} />
            <h2 className="font-semibold text-amber-300">
              Budget Alerts
            </h2>
          </div>

          <div className="space-y-3">
            {alerts.map((alert, index) => (
              <div
                key={`${alert.category}-${index}`}
                className="text-sm text-slate-300"
              >
                <span className="font-medium">{alert.category}:</span>{" "}
                {alert.message}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Budget List */}
      <section className="rounded-2xl border border-white/10 bg-[#111c30] p-5 md:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">
            Monthly Budgets
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your category-wise spending limits for this month.
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400">
            Loading budgets...
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-400">
            {error}
          </div>
        ) : currentBudgets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
            <Wallet size={36} />
            <p className="text-sm">
              No budgets created for this month yet.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-2 text-sm font-medium text-emerald-400 hover:text-emerald-300"
            >
              Create your first budget
            </button>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {currentBudgets.map((budget) => {
              const percentage = Number(
                budget.utilization_percentage || 0
              );

              return (
                <div
                  key={budget.id}
                  className="rounded-xl border border-white/10 bg-[#0b1120] p-5"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-white">
                        {budget.category}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Monthly spending limit
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        percentage >= 100
                          ? "bg-red-400/10 text-red-400"
                          : percentage >= 80
                          ? "bg-amber-400/10 text-amber-400"
                          : "bg-emerald-400/10 text-emerald-400"
                      }`}
                    >
                      {budget.spending_status}
                    </span>
                  </div>

                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-slate-400">Spent</span>
                    <span className="font-medium text-white">
                      {formatCurrency(budget.spent)}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all ${getProgressColor(
                        percentage
                      )}`}
                      style={{
                        width: `${Math.min(percentage, 100)}%`,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between gap-3 text-xs text-slate-400">
                    <span>{percentage.toFixed(1)}% used</span>
                    <span>
                      Limit: {formatCurrency(budget.monthly_limit)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                    <span className="text-sm text-slate-400">
                      Remaining
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        Number(budget.remaining) < 0
                          ? "text-red-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {formatCurrency(budget.remaining)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create Budget Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111c30] p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Create Budget
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Set a monthly spending limit for a category.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-2xl text-slate-400 hover:text-white"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateBudget} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Category
                </label>

                <input
                  type="text"
                  required
                  maxLength={100}
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  placeholder="e.g. Food, Shopping, Transport"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Monthly Limit (₹)
                </label>

                <input
                  type="number"
                  required
                  min="0.01"
                  max="999999999999.99"
                  step="0.01"
                  value={formData.monthly_limit}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      monthly_limit: e.target.value,
                    }))
                  }
                  placeholder="Enter budget amount"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Budget Month
                </label>

                <input
                  type="month"
                  required
                  value={formData.month.slice(0, 7)}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      month: `${e.target.value}-01`,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-400">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Budget"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, amount, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111c30] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className={`rounded-xl bg-white/5 p-3 ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h3 className="mt-5 text-2xl font-bold">{amount}</h3>
    </div>
  );
}
