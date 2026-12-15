
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Target,
  ChartNoAxesCombined,
  Sparkles,
  Settings,
  Bell,
  Search,
  Plus,
  TrendingUp,
  TrendingDown,
  Menu,
  LogOut,
} from "lucide-react";

import {
  Routes,
  Route,
  useNavigate,
  useLocation,
} from "react-router-dom";

import { useEffect, useState, lazy, Suspense } from "react";

import ProtectedRoute from "./components/layout/ProtectedRoute";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Budgets = lazy(() => import("./pages/Budgets"));
const FinancialGoals = lazy(() => import("./pages/FinancialGoals"));
const Analytics = lazy(() => import("./pages/Analytics"));
const AIChat = lazy(() => import("./pages/AIChat"));

import { useAuth } from "./context/useAuth";

import {
  getFinancialSummary,
  getMonthlyAnalytics,
} from "./services/analyticsService";

import { getTransactions } from "./services/transactionService";

import MonthlyFinanceChart from "./components/ui/MonthlyFinanceChart";
import RecentTransactions from "./components/ui/RecentTransactions";

// Sidebar navigation
const navigation = [
  { label: "Overview", icon: LayoutDashboard, path: "/" },
  { label: "Transactions", icon: ArrowLeftRight, path: "/transactions" },
  { label: "Budgets", icon: Wallet, path: "/budgets" },
  { label: "Financial Goals", icon: Target, path: "/financial-goals" },
  { label: "Analytics", icon: ChartNoAxesCombined, path: "/analytics" },
  { label: "AI Assistant", icon: Sparkles, path: "/ai-chat" },
];

// Dashboard
function Dashboard() {
  const { logout, email } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Financial summary state
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  // Monthly analytics state
  const [monthlyData, setMonthlyData] = useState([]);
  const [loadingMonthly, setLoadingMonthly] = useState(true);
  const [monthlyError, setMonthlyError] = useState("");

  // Transactions state
  const [transactions, setTransactions] = useState([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [transactionError, setTransactionError] = useState("");

  // Fetch financial summary
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const data = await getFinancialSummary();
        setSummary(data);
      } catch (error) {
        console.error("Failed to fetch financial summary:", error);
        setSummaryError("Unable to load financial summary.");
      } finally {
        setLoadingSummary(false);
      }
    };

    fetchSummary();
  }, []);

  // Fetch monthly analytics
  useEffect(() => {
    const fetchMonthlyData = async () => {
      try {
        const data = await getMonthlyAnalytics();
        setMonthlyData(data.monthly_data || []);
      } catch (error) {
        console.error("Failed to fetch monthly analytics:", error);
        setMonthlyError("Unable to load monthly analytics.");
      } finally {
        setLoadingMonthly(false);
      }
    };

    fetchMonthlyData();
  }, []);

  // Fetch recent transactions
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const data = await getTransactions();
        setTransactions(data);
      } catch (error) {
        console.error("Failed to fetch transactions:", error);
        setTransactionError("Unable to load recent transactions.");
      } finally {
        setLoadingTransactions(false);
      }
    };

    fetchTransactions();
  }, []);

  // Logout handler
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 md:flex">
      {/* Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-white/10 bg-[#0d1527] p-5 md:flex">
        <div className="mb-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
            <Wallet size={22} />
          </div>

          <div>
            <h1 className="text-lg font-bold">FinPilot AI</h1>
            <p className="text-xs text-slate-500">
              Your Personal CFO
            </p>
          </div>
        </div>

        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>

        <nav className="space-y-2">
          {navigation.map(({ label, icon: Icon, path }) => {
            const active = path === location.pathname;

            return (
              <button
                key={label}
                type="button"
                onClick={() => navigate(path)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  active
                    ? "bg-emerald-400/10 text-emerald-400"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-4">
          <Sparkles className="mb-3 text-emerald-400" size={22} />

          <p className="font-semibold">Smart Finance</p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Make better financial decisions with your AI assistant.
          </p>

          <button
            type="button"
            onClick={() => navigate("/ai-chat")}
            className="mt-3 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Ask FinPilot AI →
          </button>
        </div>

        <button
          type="button"
          disabled
          className="mt-5 flex cursor-not-allowed items-center gap-3 px-3 py-2 text-sm text-slate-600"
        >
          <Settings size={18} />
          Settings
        </button>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-5 md:p-8">
        {/* Topbar */}
        <header className="mb-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-white/10 p-2 md:hidden"
              aria-label="Menu"
            >
              <Menu size={20} />
            </button>

            <div>
              <h2 className="text-xl font-semibold md:text-2xl">
                Financial Overview
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Welcome to your financial command center.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="hidden rounded-xl border border-white/10 p-3 text-slate-400 sm:block"
              aria-label="Search"
            >
              <Search size={18} />
            </button>

            <button
              type="button"
              className="relative rounded-xl border border-white/10 p-3 text-slate-400"
              aria-label="Notifications"
            >
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400" />
            </button>

            {/* User account and logout */}
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-slate-200">
                  {email || "FinPilot User"}
                </p>

                <p className="text-xs text-slate-500">
                  Personal CFO Account
                </p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-slate-400 transition hover:border-red-400/30 hover:text-red-400"
              >
                <LogOut size={18} />
                <span className="text-sm">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Welcome Banner */}
        <section className="mb-7 rounded-2xl border border-emerald-400/15 bg-gradient-to-r from-emerald-400/10 to-transparent p-6">
          <p className="text-sm font-medium text-emerald-400">
            YOUR FINANCIAL JOURNEY
          </p>

          <h3 className="mt-2 text-2xl font-bold">
            Take control of your finances.
          </h3>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Track your money, manage your goals, and make smarter decisions
            with FinPilot AI.
          </p>
        </section>

        {/* Financial Summary Cards */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <SummaryCard
  title="Total Balance"
  amount={
    loadingSummary
      ? "Loading..."
      : summaryError
      ? "Unavailable"
      : `₹${Number(
          summary?.total_balance ?? summary?.net_cash_flow ?? 0
        ).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
  }
  icon={Wallet}
  subtitle="Income minus expenses (estimated)"
/>

          <SummaryCard
            title="Total Income"
            amount={
              loadingSummary
                ? "Loading..."
                : summaryError
                ? "Unavailable"
                : `₹${Number(summary?.total_income ?? 0).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
            }
            icon={TrendingUp}
            subtitle="Total recorded income"
            positive
          />

          <SummaryCard
            title="Total Expenses"
            amount={
              loadingSummary
                ? "Loading..."
                : summaryError
                ? "Unavailable"
                : `₹${Number(summary?.total_expenses ?? 0).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
            }
            icon={TrendingDown}
            subtitle="Total recorded expenses"
          />

          <SummaryCard
            title="Net Cash Flow"
            amount={
              loadingSummary
                ? "Loading..."
                : summaryError
                ? "Unavailable"
                : `₹${Number(summary?.net_cash_flow ?? 0).toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
            }
            icon={ChartNoAxesCombined}
            subtitle="Income minus expenses"
          />

          <SummaryCard
            title="Savings Rate"
            amount={
              loadingSummary
                ? "Loading..."
                : summaryError
                ? "Unavailable"
                : `${Number(summary?.savings_rate ?? 0).toFixed(2)}%`
            }
            icon={TrendingUp}
            subtitle="Percentage of income saved"
            positive
          />
        </section>

        {/* Dashboard Sections */}
        <section className="grid gap-5 xl:grid-cols-3">
          {/* Financial Analytics */}
          <div className="rounded-2xl border border-white/10 bg-[#111c30] p-6 xl:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">
                  Financial Analytics
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Monthly income and expense trends.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/analytics")}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 transition hover:border-emerald-400/40 hover:text-emerald-400"
              >
                View Analytics
              </button>
            </div>

            <div className="mt-6">
              {loadingMonthly ? (
                <div className="flex h-80 items-center justify-center text-slate-400">
                  Loading monthly analytics...
                </div>
              ) : monthlyError ? (
                <div className="flex h-80 items-center justify-center text-red-400">
                  {monthlyError}
                </div>
              ) : (
                <MonthlyFinanceChart data={monthlyData} />
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="rounded-2xl border border-white/10 bg-[#111c30] p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-semibold">
                Quick Actions
              </h3>

              <Plus size={18} className="text-slate-400" />
            </div>

            <div className="space-y-3">
              <QuickAction
                label="Add Transaction"
                icon={ArrowLeftRight}
                onClick={() => navigate("/transactions")}
              />

              <QuickAction
                label="Create Budget"
                icon={Wallet}
                onClick={() => navigate("/budgets")}
              />

              <QuickAction
                label="Set Financial Goal"
                icon={Target}
                onClick={() => navigate("/financial-goals")}
              />

              <QuickAction
                label="View Analytics"
                icon={ChartNoAxesCombined}
                onClick={() => navigate("/analytics")}
              />

              <QuickAction
                label="Ask AI Assistant"
                icon={Sparkles}
                onClick={() => navigate("/ai-chat")}
              />
            </div>
          </div>
        </section>

        {/* Recent Transactions */}
        <section className="mt-6">
          <div className="rounded-2xl border border-white/10 bg-[#111c30] p-6">
            {loadingTransactions ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Loading recent transactions...
              </div>
            ) : transactionError ? (
              <div className="py-10 text-center text-sm text-red-400">
                {transactionError}
              </div>
            ) : (
              <RecentTransactions transactions={transactions} />
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-10 border-t border-white/10 pt-5 text-center text-xs text-slate-600">
          FinPilot AI · Smarter Financial Decisions, Powered by AI
        </footer>
      </main>
    </div>
  );
}

// Summary Card Component
function SummaryCard({
  title,
  amount,
  icon: Icon,
  subtitle,
  positive,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111c30] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">
          {title}
        </p>

        <div className="rounded-xl bg-emerald-400/10 p-2 text-emerald-400">
          <Icon size={19} />
        </div>
      </div>

      <h3 className="mt-5 text-2xl font-bold">
        {amount}
      </h3>

      <p
        className={`mt-2 text-xs ${
          positive ? "text-emerald-400" : "text-slate-500"
        }`}
      >
        {subtitle}
      </p>
    </div>
  );
}

// Quick Action Component
function QuickAction({ label, icon: Icon, onClick, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-3 rounded-xl border border-white/10 p-4 text-left text-sm transition ${
        disabled
          ? "cursor-not-allowed text-slate-600 opacity-60"
          : "text-slate-300 hover:border-emerald-400/30 hover:bg-emerald-400/5"
      }`}
    >
      <Icon size={19} className="text-emerald-400" />
      {label}

      {disabled && (
        <span className="ml-auto text-xs text-slate-600">
          Soon
        </span>
      )}
    </button>
  );
}

// Application Routes
function App() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0b1120] text-emerald-400">
          Loading FinPilot AI...
        </div>
      }
    >
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/register"
        element={<Register />}
      />

      {/* Protected Dashboard */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {/* Protected Transactions Page */}
      <Route
        path="/transactions"
        element={
          <ProtectedRoute>
            <Transactions />
          </ProtectedRoute>
        }
      />

      {/* Protected Budgets Page */}
      <Route
        path="/budgets"
        element={
          <ProtectedRoute>
            <Budgets />
          </ProtectedRoute>
        }
      />

      {/* Protected Financial Goals Page */}
      <Route
        path="/financial-goals"
        element={
          <ProtectedRoute>
            <FinancialGoals />
          </ProtectedRoute>
        }
      />

      {/* Protected Analytics Page */}
      <Route
        path="/analytics"
        element={
          <ProtectedRoute>
            <Analytics />
          </ProtectedRoute>
        }
      />

      {/* Protected AI Assistant Page */}
      <Route
        path="/ai-chat"
        element={
          <ProtectedRoute>
            <AIChat />
          </ProtectedRoute>
        }
      />
         </Routes>
    </Suspense>
  );
}

export default App;
