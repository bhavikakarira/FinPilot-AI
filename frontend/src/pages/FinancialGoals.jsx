
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Target,
  Plus,
  CalendarDays,
  Wallet,
  TrendingUp,
  IndianRupee,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  getFinancialGoals,
  createFinancialGoal,
  contributeToGoal,
} from "../services/financialGoalService";

const TODAY = new Date().toLocaleDateString("en-CA");

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function FinancialGoals() {
  const navigate = useNavigate();

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showContributionModal, setShowContributionModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);

  const [goalForm, setGoalForm] = useState({
    goal_name: "",
    target_amount: "",
    current_amount: "0",
    target_date: "",
  });

  const [contributionAmount, setContributionAmount] = useState("");

  const [saving, setSaving] = useState(false);

  // Fetch financial goals
  const fetchGoals = async () => {
    try {
      setError("");
      const data = await getFinancialGoals();
      setGoals(data);
    } catch (err) {
      console.error("Failed to fetch financial goals:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load financial goals. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    const loadGoals = async () => {
      try {
        const data = await getFinancialGoals();

        if (isActive) {
          setGoals(data);
          setError("");
        }
      } catch (err) {
        if (!isActive) return;

        console.error("Failed to fetch financial goals:", err);
        setError(
          err.response?.data?.detail ||
            "Unable to load financial goals. Please try again."
        );
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadGoals();

    return () => {
      isActive = false;
    };
  }, []);

  // Create a new goal
  const handleCreateGoal = async (e) => {
    e.preventDefault();

    if (
      !goalForm.goal_name.trim() ||
      !goalForm.target_amount ||
      Number(goalForm.target_amount) <= 0
    ) {
      setError("Please enter a valid goal name and target amount.");
      return;
    }

    if (
      goalForm.current_amount !== "" &&
      Number(goalForm.current_amount) < 0
    ) {
      setError("Current saved amount cannot be negative.");
      return;
    }

    if (
      goalForm.current_amount !== "" &&
      Number(goalForm.current_amount) > Number(goalForm.target_amount)
    ) {
      setError("Current saved amount cannot exceed the target amount.");
      return;
    }

    if (
      goalForm.target_date &&
      goalForm.target_date < TODAY
    ) {
      setError("Target date cannot be in the past.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await createFinancialGoal({
        ...goalForm,
        current_amount: goalForm.current_amount || 0,
      });

      setSuccess("Financial goal created successfully!");
      setShowGoalModal(false);

      setGoalForm({
        goal_name: "",
        target_amount: "",
        current_amount: "0",
        target_date: "",
      });

      await fetchGoals();
    } catch (err) {
      console.error("Failed to create financial goal:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to create financial goal. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Add contribution
  const handleContribution = async (e) => {
    e.preventDefault();

    if (!contributionAmount || Number(contributionAmount) <= 0) {
      setError("Please enter a valid contribution amount.");
      return;
    }

    const remaining =
      Number(selectedGoal.target_amount) -
      Number(selectedGoal.current_amount);

    if (Number(contributionAmount) > remaining) {
      setError(
        `Contribution cannot exceed the remaining target of ${formatCurrency(remaining)}.`
      );
      return;
    }

    try {
      setSaving(true);
      setError("");

      await contributeToGoal(selectedGoal.id, contributionAmount);

      setSuccess("Contribution added successfully!");
      setShowContributionModal(false);
      setContributionAmount("");
      setSelectedGoal(null);

      await fetchGoals();
    } catch (err) {
      console.error("Failed to add contribution:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to add contribution. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Summary calculations
  const totalTarget = goals.reduce(
    (sum, goal) => sum + Number(goal.target_amount || 0),
    0
  );

  const totalSaved = goals.reduce(
    (sum, goal) => sum + Number(goal.current_amount || 0),
    0
  );

  const totalRemaining = Math.max(totalTarget - totalSaved, 0);

  const completedGoals = goals.filter(
    (goal) => Number(goal.current_amount) >= Number(goal.target_amount)
  ).length;

  const overallProgress =
    totalTarget > 0
      ? Math.min((totalSaved / totalTarget) * 100, 100)
      : 0;

  const openContributionModal = (goal) => {
    setSelectedGoal(goal);
    setContributionAmount("");
    setError("");
    setShowContributionModal(true);
  };

  return (
    <div className="min-h-screen bg-[#0b1120] px-5 py-7 text-slate-100 md:px-8">

      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mb-5 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <h1 className="text-3xl font-bold">Financial Goals</h1>

          <p className="mt-2 text-sm text-slate-400">
            Set financial targets and track your savings journey.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError("");
            setSuccess("");
            setShowGoalModal(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
        >
          <Plus size={18} />
          Create Goal
        </button>
      </header>

      {/* Messages */}
      {error && !showGoalModal && !showContributionModal && (
        <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-400">
          {success}
        </div>
      )}

      {/* Summary Cards */}
      <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          title="Total Target"
          amount={formatCurrency(totalTarget)}
          icon={Target}
        />

        <SummaryCard
          title="Total Saved"
          amount={formatCurrency(totalSaved)}
          icon={Wallet}
        />

        <SummaryCard
          title="Remaining Amount"
          amount={formatCurrency(totalRemaining)}
          icon={IndianRupee}
        />

        <SummaryCard
          title="Goals Completed"
          amount={`${completedGoals} / ${goals.length}`}
          icon={TrendingUp}
        />

      </section>

      {/* Overall Progress */}
      <section className="mb-8 rounded-2xl border border-white/10 bg-[#111c30] p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Overall Savings Progress</h2>
            <p className="mt-1 text-sm text-slate-500">
              Your combined progress across all financial goals.
            </p>
          </div>

          <span className="text-lg font-bold text-emerald-400">
            {overallProgress.toFixed(1)}%
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-slate-700">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all"
            style={{ width: `${overallProgress}%` }}
          />
        </div>

        <div className="mt-3 flex justify-between text-xs text-slate-400">
          <span>{formatCurrency(totalSaved)} saved</span>
          <span>{formatCurrency(totalTarget)} target</span>
        </div>
      </section>

      {/* Goals List */}
      <section className="rounded-2xl border border-white/10 bg-[#111c30] p-6">

        <div className="mb-6">
          <h2 className="text-lg font-semibold">Your Financial Goals</h2>
          <p className="mt-1 text-sm text-slate-500">
            Monitor your targets and add savings contributions.
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400">
            Loading financial goals...
          </div>
        ) : goals.length === 0 ? (
          <div className="py-16 text-center">
            <Target size={42} className="mx-auto mb-4 text-slate-500" />

            <h3 className="font-semibold">No financial goals yet</h3>

            <p className="mt-2 text-sm text-slate-500">
              Create your first financial goal to start tracking your savings.
            </p>

            <button
              type="button"
              onClick={() => setShowGoalModal(true)}
              className="mt-5 font-medium text-emerald-400 hover:text-emerald-300"
            >
              Create your first goal
            </button>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {goals.map((goal) => {
              const progress = Math.min(
                Math.max(Number(goal.progress_percentage || 0), 0),
                100
              );

              const isCompleted =
                Number(goal.current_amount) >= Number(goal.target_amount);

              return (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-white/10 bg-[#0b1120] p-5"
                >
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">
                        {goal.goal_name}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Financial savings goal
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        isCompleted
                          ? "bg-emerald-400/10 text-emerald-400"
                          : "bg-blue-400/10 text-blue-400"
                      }`}
                    >
                      {isCompleted ? "Completed" : "In Progress"}
                    </span>
                  </div>

                  <div className="mb-3 flex justify-between text-sm">
                    <span className="text-slate-400">Saved</span>
                    <span className="font-semibold">
                      {formatCurrency(goal.current_amount)}
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-700">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-400">
                    <span>{progress.toFixed(2)}% completed</span>
                    <span>
                      Target: {formatCurrency(goal.target_amount)}
                    </span>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-white/10 pt-4">

                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-400">
                        Remaining amount
                      </span>

                      <span className="font-semibold text-emerald-400">
                        {formatCurrency(
                          Math.max(
                            Number(goal.target_amount) -
                              Number(goal.current_amount),
                            0
                          )
                        )}
                      </span>
                    </div>

                    {goal.target_date && (
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex items-center gap-2 text-slate-400">
                          <CalendarDays size={15} />
                          Target date
                        </span>

                        <span className="text-slate-300">
                          {new Date(
                            `${goal.target_date}T00:00:00`
                          ).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    )}

                    {goal.monthly_savings_required !== null &&
                      goal.monthly_savings_required !== undefined && (
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="text-slate-400">
                            Monthly savings required
                          </span>

                          <span className="font-semibold text-blue-400">
                            {formatCurrency(goal.monthly_savings_required)}
                          </span>
                        </div>
                      )}

                  </div>

                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={() => openContributionModal(goal)}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 py-3 text-sm font-medium text-emerald-400 transition hover:bg-emerald-400/10"
                    >
                      <Plus size={17} />
                      Add Contribution
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </section>

      {/* Create Goal Modal */}
      {showGoalModal && (
        <Modal
          title="Create Financial Goal"
          onClose={() => setShowGoalModal(false)}
        >
          <form onSubmit={handleCreateGoal} className="space-y-4">

            <FormField label="Goal Name">
              <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g. Buy a Laptop"
                value={goalForm.goal_name}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    goal_name: e.target.value,
                  })
                }
                className="form-input"
              />
            </FormField>

            <FormField label="Target Amount (₹)">
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="100000"
                value={goalForm.target_amount}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    target_amount: e.target.value,
                  })
                }
                className="form-input"
              />
            </FormField>

            <FormField label="Already Saved (₹)">
              <input
                type="number"
                min="0"
                step="0.01"
                value={goalForm.current_amount}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    current_amount: e.target.value,
                  })
                }
                className="form-input"
              />
            </FormField>

            <FormField label="Target Date (Optional)">
              <input
                type="date"
                min={TODAY}
                value={goalForm.target_date}
                onChange={(e) =>
                  setGoalForm({
                    ...goalForm,
                    target_date: e.target.value,
                  })
                }
                className="form-input"
              />
            </FormField>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-400 px-5 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Goal"}
              </button>
            </div>

          </form>
        </Modal>
      )}

      {/* Contribution Modal */}
      {showContributionModal && selectedGoal && (
        <Modal
          title="Add Contribution"
          onClose={() => setShowContributionModal(false)}
        >
          <form onSubmit={handleContribution} className="space-y-4">

            <div className="rounded-xl border border-white/10 bg-[#0b1120] p-4">
              <p className="text-sm text-slate-400">Goal</p>
              <p className="mt-1 font-semibold">
                {selectedGoal.goal_name}
              </p>

              <p className="mt-3 text-sm text-slate-400">
                Remaining target
              </p>

              <p className="mt-1 font-semibold text-emerald-400">
                {formatCurrency(
                  Number(selectedGoal.target_amount) -
                    Number(selectedGoal.current_amount)
                )}
              </p>
            </div>

            <FormField label="Contribution Amount (₹)">
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="5000"
                value={contributionAmount}
                onChange={(e) => setContributionAmount(e.target.value)}
                className="form-input"
              />
            </FormField>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowContributionModal(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-400 px-5 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Add Contribution"}
              </button>
            </div>

          </form>
        </Modal>
      )}

      {/* Component Styles */}
      <style>{`
        .form-input {
          width: 100%;
          margin-top: 8px;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 10px;
          background: #0b1120;
          color: white;
          padding: 12px;
          outline: none;
        }

        .form-input:focus {
          border-color: #34d399;
        }

        .form-input::placeholder {
          color: #64748b;
        }

        .form-input::-webkit-calendar-picker-indicator {
          cursor: pointer;
          filter: invert(1);
        }
      `}</style>

    </div>
  );
}

// Summary Card
function SummaryCard({ title, amount, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111c30] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className="rounded-xl bg-emerald-400/10 p-2 text-emerald-400">
          <Icon size={19} />
        </div>
      </div>

      <h3 className="mt-5 text-2xl font-bold">{amount}</h3>
    </div>
  );
}

// Form Field
function FormField({ label, children }) {
  return (
    <label className="block text-sm text-slate-300">
      {label}
      {children}
    </label>
  );
}

// Modal
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[#111c30] p-6 shadow-2xl">

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        {children}

      </div>
    </div>
  );
}
