
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { sendAIMessage } from "../services/aiChatService";

import {
  Bot,
  User,
  Send,
  Trash2,
  Sparkles,
  LoaderCircle,
  MessageSquare,
  Wallet,
} from "lucide-react";

const suggestedQuestions = [
  {
    title: "Analyse my finances",
    description: "Understand my income, expenses and savings.",
    question: "Analyse my available income and expenses.",
  },
  {
    title: "Improve my savings",
    description: "Find ways to save more money.",
    question: "How can I improve my savings?",
  },
  {
    title: "Check my budgets",
    description: "Review my spending against my budgets.",
    question: "Am I staying within my budgets?",
  },
  {
    title: "Reach my goals",
    description: "Get a plan for my financial goals.",
    question: "How can I reach my financial goals faster?",
  },
];

// Markdown renderer for polished AI responses
function AIResponse({ content }) {
  return (
    <div className="ai-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-6 mb-3 text-xl font-bold text-white first:mt-0">
              {children}
            </h2>
          ),

          h2: ({ children }) => (
            <h3 className="mt-6 mb-3 text-lg font-bold text-white">
              {children}
            </h3>
          ),

          h3: ({ children }) => (
            <h4 className="mt-5 mb-2 text-base font-semibold text-violet-300">
              {children}
            </h4>
          ),

          p: ({ children }) => (
            <p className="mb-3 text-sm leading-7 text-slate-300 last:mb-0">
              {children}
            </p>
          ),

          strong: ({ children }) => (
            <strong className="font-semibold text-white">
              {children}
            </strong>
          ),

          em: ({ children }) => (
            <em className="italic text-slate-300">
              {children}
            </em>
          ),

          ul: ({ children }) => (
            <ul className="my-3 ml-5 list-disc space-y-2 text-sm leading-7 text-slate-300 marker:text-violet-400">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="my-3 ml-5 list-decimal space-y-2 text-sm leading-7 text-slate-300 marker:font-semibold marker:text-violet-400">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="pl-1">{children}</li>
          ),

          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-2 border-violet-400 bg-violet-500/5 py-3 pl-4 pr-3 rounded-r-lg">
              {children}
            </blockquote>
          ),

          hr: () => (
            <hr className="my-5 border-slate-700" />
          ),

          table: ({ children }) => (
            <div className="my-5 w-full overflow-x-auto rounded-xl border border-slate-700">
              <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),

          thead: ({ children }) => (
            <thead className="bg-slate-700/70 text-slate-100">
              {children}
            </thead>
          ),

          tbody: ({ children }) => (
            <tbody className="divide-y divide-slate-700/70">
              {children}
            </tbody>
          ),

          tr: ({ children }) => (
            <tr className="hover:bg-white/[0.02]">
              {children}
            </tr>
          ),

          th: ({ children }) => (
            <th className="px-4 py-3 font-semibold whitespace-nowrap">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="px-4 py-3 text-slate-300">
              {children}
            </td>
          ),

          code: ({ children, className }) => {
            const isBlock = Boolean(className);

            return isBlock ? (
              <code className="block overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-300">
                {children}
              </code>
            ) : (
              <code className="rounded bg-slate-950 px-1.5 py-1 text-xs text-violet-300">
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default function AIChat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Welcome to **FinPilot AI**. I'm your personal financial assistant.\n\nI can help you understand your spending, analyse your budgets, track your savings and make progress towards your financial goals.\n\nWhat would you like to explore today?",
    },
  ]);

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


const handleSend = async (message = question) => {
  const trimmedQuestion = message.trim();

  if (!trimmedQuestion || loading) return;

  // Capture previous conversation before adding the new question
  const history = messages
    .filter((item) => item.role === "user" || item.role === "assistant")
    .map((item) => ({
      role: item.role,
      content: item.content,
    }));

  setMessages((previous) => [
    ...previous,
    { role: "user", content: trimmedQuestion },
  ]);

  setQuestion("");
  setError("");
  setLoading(true);

  try {
    const result = await sendAIMessage(trimmedQuestion, history);

    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        content:
          result.response ||
          "I couldn't generate a response. Please try again.",
      },
    ]);
  } catch (err) {
    setError(
      err.response?.data?.detail ||
        "Unable to connect to FinPilot AI. Please try again."
    );
  } finally {
    setLoading(false);
  }
};

  const handleClear = () => {
    if (loading) return;

    setMessages([
      {
        role: "assistant",
        content:
          "Your conversation has been cleared. I'm ready to help with your finances!",
      },
    ]);

    setError("");
    setQuestion("");
  };

  return (
    <div className="min-h-screen bg-[#0b1120] px-4 py-6 text-white md:px-8 md:py-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <header className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10">
              <Sparkles size={27} className="text-violet-400" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                  AI Financial Assistant
                </h1>

                <span className="rounded-full border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                  AI Powered
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-400">
                Your personal financial intelligence companion.
              </p>
            </div>
          </div>

          <button
            onClick={handleClear}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:border-red-400/40 hover:bg-red-400/5 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={16} />
            Clear conversation
          </button>
        </header>

        {/* Main Chat Card */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111c30] shadow-2xl shadow-black/20">

          {/* Assistant Status */}
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10">
                <Bot size={21} className="text-violet-400" />
              </div>

              <div>
                <p className="text-sm font-semibold text-white">
                  FinPilot AI
                </p>

                <div className="mt-1 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="text-xs text-slate-400">
                    Financial assistant
                  </span>
                </div>
              </div>
            </div>

            <span className="text-xs text-slate-500">
              Powered by Groq
            </span>
          </div>

          {/* Messages */}
          <div className="min-h-[420px] max-h-[620px] space-y-7 overflow-y-auto p-5 md:p-7">

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 md:gap-4 ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10">
                    <Bot size={19} className="text-violet-400" />
                  </div>
                )}

                <div
                  className={`min-w-0 max-w-[90%] rounded-2xl p-4 md:p-5 ${
                    message.role === "user"
                      ? "rounded-tr-sm bg-violet-600 text-white md:max-w-[75%]"
                      : "rounded-tl-sm border border-white/5 bg-slate-800/70 text-slate-200 md:max-w-[90%]"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <AIResponse content={message.content} />
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm leading-7">
                      {message.content}
                    </p>
                  )}
                </div>

                {message.role === "user" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-700">
                    <User size={18} className="text-slate-300" />
                  </div>
                )}
              </div>
            ))}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10">
                  <Bot size={19} className="text-violet-400" />
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-slate-800/70 px-4 py-3">
                  <LoaderCircle
                    size={17}
                    className="animate-spin text-violet-400"
                  />
                  <span className="text-sm text-slate-400">
                    Analysing your financial data...
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Suggested Questions */}
          {messages.length === 1 && !loading && (
            <div className="border-t border-white/5 px-5 py-6 md:px-7">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles size={16} className="text-violet-400" />
                <h3 className="text-sm font-semibold text-slate-200">
                  Explore your finances
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {suggestedQuestions.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => handleSend(item.question)}
                    className="rounded-xl border border-white/10 bg-slate-800/40 p-4 text-left transition hover:border-violet-400/40 hover:bg-violet-500/5"
                  >
                    <p className="text-sm font-semibold text-slate-200">
                      {item.title}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mx-5 mb-4 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300 md:mx-7">
              {error}
            </div>
          )}

          {/* Message Input */}
          <div className="border-t border-white/10 bg-[#0d1729] p-4 md:p-5">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-3"
            >
              <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-700 bg-slate-800/80 px-4 transition focus-within:border-violet-400/60">
                <MessageSquare
                  size={18}
                  className="shrink-0 text-slate-500"
                />

                <input
                  type="text"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Ask anything about your finances..."
                  disabled={loading}
                  className="min-w-0 flex-1 bg-transparent py-4 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !question.trim()}
                aria-label="Send message"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={19} />
              </button>
            </form>

            <p className="mt-3 text-center text-[11px] text-slate-500">
              FinPilot AI provides informational financial guidance based on
              your available financial data.
            </p>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-600">
          <Wallet size={14} />
          <span>FinPilot AI · Your Personal CFO</span>
        </footer>
      </div>
    </div>
  );
}
