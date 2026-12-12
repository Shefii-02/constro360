
import type { Lead, PaginatedResponse } from '../types/lead.types';


interface PaginationProps {
  meta: PaginatedResponse<Lead>['meta'];
  onPageChange: (page: number) => void;
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  const { current_page, last_page, total, per_page } = meta;
  if (last_page <= 1) return null;

  const from = (current_page - 1) * per_page + 1;
  const to = Math.min(current_page * per_page, total);

  return (
    <div className="flex items-center justify-between px-4 py-3 text-sm text-[--steel]">
      <span>{from}–{to} of {total}</span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page <= 1}
          className="px-3 py-1.5 border border-[--line] rounded-lg disabled:opacity-40"
        >
          Previous
        </button>
        <span>Page {current_page} of {last_page}</span>
        <button
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page >= last_page}
          className="px-3 py-1.5 border border-[--line] rounded-lg disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}