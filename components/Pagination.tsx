import React from 'react';

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  itemLabel?: string;
}

const selectClassName =
  'px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-800 text-xs sm:text-sm focus:ring-2 focus:ring-teal-700/30 focus:border-teal-700 outline-none transition-all appearance-none cursor-pointer';

const navBtnClassName =
  'px-3 sm:px-4 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 bg-white hover:bg-slate-50 hover:border-teal-700/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-medium touch-manipulation';

export const Pagination: React.FC<PaginationProps> = ({
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  itemLabel = 'items',
}) => {
  const showPageSize = Boolean(onPageSizeChange);
  const resolvedTotalPages =
    totalPages > 0 ? totalPages : Math.max(1, Math.ceil(totalCount / Math.max(pageSize, 1)));
  const showPager = totalCount > 0;

  if (totalCount === 0 && !showPageSize) {
    return null;
  }

  const getPageNumbers = (): (number | '…')[] => {
    const pages: (number | '…')[] = [];
    const last = resolvedTotalPages;

    if (last <= 7) {
      for (let i = 1; i <= last; i++) pages.push(i);
      return pages;
    }

    pages.push(1);

    const start = Math.max(2, page - 1);
    const end = Math.min(last - 1, page + 1);

    if (start > 2) pages.push('…');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < last - 1) pages.push('…');

    pages.push(last);
    return pages;
  };

  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);

  return (
    <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between p-3 sm:p-4 lg:p-5 w-full bg-white rounded-2xl shadow-sm border border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 min-w-0">
        <div className="text-xs sm:text-sm text-slate-600 font-medium">
          {totalCount === 0
            ? `No ${itemLabel}`
            : `Showing ${rangeStart} to ${rangeEnd} of ${totalCount} ${itemLabel}`}
        </div>
        {showPageSize && (
          <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 min-w-0">
            <span className="font-medium whitespace-nowrap">Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
              className={`${selectClassName} !w-auto min-w-0 max-w-full sm:min-w-[5rem]`}
              aria-label="Rows per page"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size} className="bg-white text-slate-800">
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {showPager && (
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
            className={navBtnClassName}
          >
            <span className="hidden sm:inline">Previous</span>
            <span className="sm:hidden">Prev</span>
          </button>
          <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap">
            {getPageNumbers().map((pageNum, index) => {
              if (pageNum === '…') {
                return (
                  <span key={`ellipsis-${index}`} className="px-2 text-slate-400 select-none">
                    …
                  </span>
                );
              }
              const isActive = page === pageNum;
              return (
                <button
                  type="button"
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-w-[2.25rem] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all touch-manipulation ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-sm border border-teal-700'
                      : 'text-slate-800 bg-white border border-slate-300 hover:bg-teal-50 hover:border-teal-700/50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= resolvedTotalPages}
            className={navBtnClassName}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
