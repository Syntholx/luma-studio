type PaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  ariaLabel: string;
};

export function Pagination(props: PaginationProps) {
  if (props.totalPages <= 1) return null;
  return (
    <nav
      className="mt-6 flex items-center justify-between gap-3"
      aria-label={props.ariaLabel}
    >
      <button
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#ded5cb] bg-white px-4 text-sm font-medium text-[#765341] hover:bg-[#efe7dd] disabled:cursor-not-allowed disabled:opacity-40"
        type="button"
        disabled={props.currentPage === 1}
        onClick={() => props.onPageChange(props.currentPage - 1)}
      >
        Previous
      </button>
      <p className="text-sm font-medium text-[#765341]">
        Page {props.currentPage} of {props.totalPages}
      </p>
      <button
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#ded5cb] bg-white px-4 text-sm font-medium text-[#765341] hover:bg-[#efe7dd] disabled:cursor-not-allowed disabled:opacity-40"
        type="button"
        disabled={props.currentPage === props.totalPages}
        onClick={() => props.onPageChange(props.currentPage + 1)}
      >
        Next
      </button>
    </nav>
  );
}
