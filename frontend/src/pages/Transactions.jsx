
import {
  ArrowLeft,
  Plus,
  Search,
  Filter,
  Wallet,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Trash2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "../services/transactionService";

// Current date is calculated once at module load, not during component render.
const TODAY = new Date().toISOString().split("T")[0];

// Currency formatter
const formatCurrency = (amount, currency = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
};

export default function Transactions() {
  const navigate = useNavigate();

  // Transaction data
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search and filter
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");

  // Add transaction states
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    transaction_date: TODAY,
    description: "",
    amount: "",
    currency: "INR",
    transaction_type: "expense",
    category: "Uncategorized",
  });

  // Edit transaction states
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete transaction states
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  // Fetch transactions
  const fetchTransactions = async () => {
    try {
      const data = await getTransactions();
      setTransactions(data);
      setError("");
    } catch (err) {
      console.error("Failed to fetch transactions:", err);
      setError("Unable to load transactions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isActive = true;

    const loadTransactions = async () => {
      try {
        const data = await getTransactions();

        if (!isActive) return;

        setTransactions(data);
        setError("");
      } catch (err) {
        if (!isActive) return;

        console.error("Failed to fetch transactions:", err);
        setError("Unable to load transactions.");
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadTransactions();

    return () => {
      isActive = false;
    };
  }, []);

  // Calculate financial summary
  const totalIncome = transactions
    .filter((t) => t.transaction_type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = transactions
    .filter((t) => t.transaction_type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netCashFlow = totalIncome - totalExpenses;

  // Search and filter
  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch =
      transaction.description
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      transaction.category
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesFilter =
      selectedFilter === "all" ||
      transaction.transaction_type === selectedFilter;

    return matchesSearch && matchesFilter;
  });

  // Open Add Transaction modal
  const openAddForm = () => {
    setFormError("");
    setShowAddForm(true);
  };

  // Create transaction
  const handleAddTransaction = async (e) => {
    e.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      await createTransaction({
        ...formData,
        amount: Number(formData.amount),
        description: formData.description.trim(),
        category: formData.category.trim(),
      });

      await fetchTransactions();

      setFormData({
        transaction_date: TODAY,
        description: "",
        amount: "",
        currency: "INR",
        transaction_type: "expense",
        category: "Uncategorized",
      });

      setShowAddForm(false);
    } catch (err) {
      console.error("Failed to create transaction:", err);

      setFormError(
        err.response?.data?.detail || "Unable to create transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  // Open Edit Transaction modal
  const handleEditTransaction = (transaction) => {
    setEditingTransaction({
      ...transaction,
      amount: String(transaction.amount),
    });

    setEditError("");
    setShowEditForm(true);
  };

  // Update transaction
  const handleUpdateTransaction = async (e) => {
    e.preventDefault();

    if (!editingTransaction) return;

    setUpdating(true);
    setEditError("");

    try {
      await updateTransaction(editingTransaction.id, {
        transaction_date: editingTransaction.transaction_date,
        description: editingTransaction.description.trim(),
        amount: Number(editingTransaction.amount),
        currency: editingTransaction.currency,
        transaction_type: editingTransaction.transaction_type,
        category: editingTransaction.category.trim(),
      });

      await fetchTransactions();

      setShowEditForm(false);
      setEditingTransaction(null);
    } catch (err) {
      console.error("Failed to update transaction:", err);

      setEditError(
        err.response?.data?.detail || "Unable to update transaction."
      );
    } finally {
      setUpdating(false);
    }
  };

  // Close Edit modal
  const closeEditForm = () => {
    setShowEditForm(false);
    setEditingTransaction(null);
    setEditError("");
  };

  // Delete transaction
  const handleDeleteTransaction = async (transaction) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${transaction.description}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(transaction.id);
    setDeleteError("");

    try {
      await deleteTransaction(transaction.id);

      // Remove deleted transaction from the frontend state
      setTransactions((prev) =>
        prev.filter((item) => item.id !== transaction.id)
      );

    } catch (err) {
      console.error("Failed to delete transaction:", err);

      setDeleteError(
        err.response?.data?.detail ||
          "Unable to delete transaction. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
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
            Transactions
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Track and manage your income and expenses.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
        >
          <Plus size={18} />
          Add Transaction
        </button>

      </header>

      {/* Summary Cards */}
      <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <SummaryCard
          title="Total Income"
          amount={formatCurrency(totalIncome)}
          icon={TrendingUp}
          color="text-emerald-400"
        />

        <SummaryCard
          title="Total Expenses"
          amount={formatCurrency(totalExpenses)}
          icon={TrendingDown}
          color="text-red-400"
        />

        <SummaryCard
          title="Net Cash Flow"
          amount={formatCurrency(netCashFlow)}
          icon={Wallet}
          color="text-blue-400"
        />

      </section>

      {/* Transactions Table */}
      <section className="rounded-2xl border border-white/10 bg-[#111c30] p-5 md:p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-lg font-semibold">
              All Transactions
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your complete transaction history.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">

            {/* Search */}
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0b1120] px-3 py-2">
              <Search size={17} className="text-slate-500" />

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search transactions..."
                className="w-40 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            {/* Filter */}
            <div className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2">
              <Filter size={16} className="text-slate-400" />

              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="bg-transparent text-sm text-slate-300 outline-none"
              >
                <option value="all" className="bg-[#111c30]">
                  All Types
                </option>

                <option value="income" className="bg-[#111c30]">
                  Income
                </option>

                <option value="expense" className="bg-[#111c30]">
                  Expenses
                </option>
              </select>
            </div>

          </div>

        </div>

        {/* Delete Error */}
        {deleteError && (
          <div className="mb-4 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-400">
            {deleteError}
          </div>
        )}

        {/* Loading and Error States */}
        {loading ? (
          <div className="py-16 text-center text-slate-400">
            Loading transactions...
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-400">
            {error}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-slate-500">
            <CalendarDays size={35} />

            <p className="text-sm">
              No transactions found.
            </p>
          </div>
        ) : (

          /* Transactions Table */
          <div className="overflow-x-auto">

            <table className="w-full min-w-[750px] text-left">

              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-4">Transaction</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Date</th>
                  <th className="px-4 py-4">Type</th>
                  <th className="px-4 py-4 text-right">Amount</th>
                  <th className="px-4 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    className="border-b border-white/5 transition hover:bg-white/[0.02]"
                  >

                    {/* Description */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">

                        <div
                          className={`rounded-xl p-2 ${
                            transaction.transaction_type === "income"
                              ? "bg-emerald-400/10 text-emerald-400"
                              : "bg-red-400/10 text-red-400"
                          }`}
                        >
                          {transaction.transaction_type === "income" ? (
                            <ArrowDownLeft size={18} />
                          ) : (
                            <ArrowUpRight size={18} />
                          )}
                        </div>

                        <span className="text-sm font-medium text-slate-200">
                          {transaction.description}
                        </span>

                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-4 text-sm text-slate-400">
                      {transaction.category}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-4 text-sm text-slate-400">
                      {new Date(
                        `${transaction.transaction_date}T00:00:00`
                      ).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    {/* Type */}
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          transaction.transaction_type === "income"
                            ? "bg-emerald-400/10 text-emerald-400"
                            : "bg-red-400/10 text-red-400"
                        }`}
                      >
                        {transaction.transaction_type}
                      </span>
                    </td>

                    {/* Amount */}
                    <td
                      className={`px-4 py-4 text-right text-sm font-semibold ${
                        transaction.transaction_type === "income"
                          ? "text-emerald-400"
                          : "text-red-400"
                      }`}
                    >
                      {transaction.transaction_type === "income" ? "+" : "-"}
                      {formatCurrency(
                        transaction.amount,
                        transaction.currency
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">

                        {/* Edit */}
                        <button
                          onClick={() =>
                            handleEditTransaction(transaction)
                          }
                          title="Edit transaction"
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-400/10 hover:text-emerald-400"
                        >
                          <Pencil size={16} />
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() =>
                            handleDeleteTransaction(transaction)
                          }
                          disabled={deletingId === transaction.id}
                          title="Delete transaction"
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-red-400/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === transaction.id ? (
                            <span className="text-xs">...</span>
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

      </section>

      {/* ADD TRANSACTION MODAL */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111c30] p-6 shadow-2xl">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Add Transaction
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Record your income or expenses.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-2xl text-slate-400 hover:text-white"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={handleAddTransaction}
              className="space-y-4"
            >

              {/* Transaction Type */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Transaction Type
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {["income", "expense"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          transaction_type: type,
                        }))
                      }
                      className={`rounded-xl border p-3 text-sm font-medium capitalize transition ${
                        formData.transaction_type === type
                          ? type === "income"
                            ? "border-emerald-400 bg-emerald-400/10 text-emerald-400"
                            : "border-red-400 bg-red-400/10 text-red-400"
                          : "border-white/10 text-slate-400 hover:bg-white/5"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Description
                </label>

                <input
                  type="text"
                  required
                  maxLength={500}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="e.g. Monthly salary"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Amount (₹)
                </label>

                <input
                  type="number"
                  required
                  min="0.01"
                  max="999999999999.99"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      amount: e.target.value,
                    }))
                  }
                  placeholder="Enter amount"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Category */}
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
                  placeholder="e.g. Food, Salary, Shopping"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Date */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Transaction Date
                </label>

                <input
                  type="date"
                  required
                  value={formData.transaction_date}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      transaction_date: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Error */}
              {formError && (
                <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-400">
                  {formError}
                </p>
              )}

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Transaction"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* EDIT TRANSACTION MODAL */}
      {showEditForm && editingTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111c30] p-6 shadow-2xl">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Edit Transaction
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Update your transaction details.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditForm}
                className="text-2xl text-slate-400 hover:text-white"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={handleUpdateTransaction}
              className="space-y-4"
            >

              {/* Transaction Type */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Transaction Type
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {["income", "expense"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setEditingTransaction((prev) => ({
                          ...prev,
                          transaction_type: type,
                        }))
                      }
                      className={`rounded-xl border p-3 text-sm font-medium capitalize transition ${
                        editingTransaction.transaction_type === type
                          ? type === "income"
                            ? "border-emerald-400 bg-emerald-400/10 text-emerald-400"
                            : "border-red-400 bg-red-400/10 text-red-400"
                          : "border-white/10 text-slate-400 hover:bg-white/5"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Description
                </label>

                <input
                  type="text"
                  required
                  maxLength={500}
                  value={editingTransaction.description}
                  onChange={(e) =>
                    setEditingTransaction((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Amount */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Amount (₹)
                </label>

                <input
                  type="number"
                  required
                  min="0.01"
                  max="999999999999.99"
                  step="0.01"
                  value={editingTransaction.amount}
                  onChange={(e) =>
                    setEditingTransaction((prev) => ({
                      ...prev,
                      amount: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Category */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Category
                </label>

                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editingTransaction.category}
                  onChange={(e) =>
                    setEditingTransaction((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Date */}
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Transaction Date
                </label>

                <input
                  type="date"
                  required
                  value={editingTransaction.transaction_date}
                  onChange={(e) =>
                    setEditingTransaction((prev) => ({
                      ...prev,
                      transaction_date: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1120] p-3 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              {/* Error */}
              {editError && (
                <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-400">
                  {editError}
                </p>
              )}

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeEditForm}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={updating}
                  className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updating ? "Updating..." : "Save Changes"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

// Summary Card Component
function SummaryCard({ title, amount, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111c30] p-5">

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">
          {title}
        </p>

        <div className={`rounded-xl bg-white/5 p-3 ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h3 className="mt-5 text-2xl font-bold">
        {amount}
      </h3>

    </div>
  );
}
