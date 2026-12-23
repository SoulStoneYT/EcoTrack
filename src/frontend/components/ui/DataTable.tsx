import * as React from "react";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  caption?: string;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  onRowClick,
  emptyMessage = "No records found.",
}: DataTableProps<T>) {
  return (
    <>
      {/* Mobile stacked view (<640px) */}
      <div className="space-y-3 sm:hidden" aria-label={caption ?? "Data list"}>
        {rows.length === 0 ? (
          <div className="rounded-lg border border-border-default bg-bg-surface px-4 py-8 text-center text-sm text-text-secondary">
            {emptyMessage}
          </div>
        ) : (
          rows.map((row) => (
            <div
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`rounded-lg border border-border-default bg-bg-surface p-4 space-y-2 ${
                onRowClick ? "cursor-pointer hover:border-border-strong" : ""
              }`}
            >
              {columns.map((col) => (
                <div key={col.key} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-xs font-medium text-text-secondary shrink-0">
                    {col.header}
                  </span>
                  <div className="text-right text-text-primary min-w-0 break-words">
                    {col.render(row)}
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Tablet+ table view */}
      <div
        tabIndex={0}
        aria-label={caption ?? "Data table"}
        className="hidden sm:block w-full overflow-x-auto rounded-lg border border-border-default bg-bg-surface"
      >
      <table className="w-full border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-bg-subtle border-b border-border-default">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-3 text-xs font-medium uppercase tracking-[0.5px] text-text-secondary ${col.className ?? ""}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-default">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-sm text-text-secondary"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={
                  onRowClick
                    ? "cursor-pointer transition-colors hover:bg-bg-page"
                    : "transition-colors hover:bg-bg-page/60"
                }
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 text-text-primary ${col.className ?? ""}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>
    </>
  );
}
