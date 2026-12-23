import * as React from "react";

export interface ListRowProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  trailing?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function ListRow({
  title,
  description,
  trailing,
  onClick,
  className = "",
}: ListRowProps) {
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className={[
        "flex min-h-[48px] w-full flex-col items-start justify-between gap-2 border-b border-bg-subtle px-4 py-3 text-left transition-colors sm:flex-row sm:items-center sm:gap-4",
        onClick
          ? "cursor-pointer hover:bg-bg-page active:bg-text-primary/5"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="min-w-0 flex-1">
        <div className="text-base text-text-primary break-words">{title}</div>
        {description && (
          <div className="text-sm text-text-secondary break-words">
            {description}
          </div>
        )}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </Tag>
  );
}
