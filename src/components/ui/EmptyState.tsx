import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  body: string;
  action?: ReactNode;
}

export function EmptyState({ title, body, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D9C4AE] bg-white/60 px-6 py-12 text-center">
      <p className="font-display text-lg font-bold text-[#24140D]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#6B5C52]">{body}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
