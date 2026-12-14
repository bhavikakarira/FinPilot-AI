
import { ArrowDownLeft, ArrowUpRight, Receipt } from "lucide-react";

export default function RecentTransactions({ transactions = [] }) {
  const recentTransactions = transactions.slice(0, 5);

  const formatAmount = (amount, currency) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount));
  };

  const formatDate = (date) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#111c30] p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-white">
            Recent Transactions
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Your latest financial activity
          </p>
        </div>

        <Receipt size={21} className="text-emerald-400" />
      </div>

      {recentTransactions.length === 0 ? (
        <div className="flex min-h-40 flex-col items-center justify-center text-center">
          <Receipt size={32} className="text-slate-600" />
          <p className="mt-3 text-sm text-slate-400">
            No transactions yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Your financial activity will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {recentTransactions.map((transaction) => {
            const isIncome =
              transaction.transaction_type === "income";

            return (
              <div
                key={transaction.id}
                className="flex items-center justify-between gap-3 border-b border-white/5 pb-4 last:border-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`rounded-xl p-3 ${
                      isIncome
                        ? "bg-emerald-400/10 text-emerald-400"
                        : "bg-red-400/10 text-red-400"
                    }`}
                  >
                    {isIncome ? (
                      <ArrowDownLeft size={19} />
                    ) : (
                      <ArrowUpRight size={19} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {transaction.description}
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {transaction.category} ·{" "}
                      {formatDate(transaction.transaction_date)}
                    </p>
                  </div>
                </div>

                <p
                  className={`shrink-0 text-sm font-semibold ${
                    isIncome
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {isIncome ? "+" : "-"}
                  {formatAmount(
                    transaction.amount,
                    transaction.currency
                  )}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
