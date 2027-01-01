import Link from "next/link";

export function Logo({
  className = "",
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="AI Role Chatbot home"
      className={`group flex items-center gap-2.5 ${className}`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
        <svg viewBox="0 0 24 24" fill="none" className="h-4.5 w-4.5">
          <path
            d="M12 3.5l1.9 5.1 5.6.4-4.3 3.6 1.3 5.5-4.9-3.4-4.9 3.4 1.3-5.5L4.5 9l5.6-.4L12 3.5z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span
        className={`text-[15px] font-semibold tracking-tight ${
          light ? "text-white" : "text-slate-900"
        }`}
      >
        AI Role <span className="text-indigo-500">Chatbot</span>
      </span>
    </Link>
  );
}