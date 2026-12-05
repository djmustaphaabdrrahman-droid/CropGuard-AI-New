import { ReactNode, ReactElement } from "react";

interface SummaryCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  status?: "safe" | "warning" | "danger";
  description?: string;
}

export function SummaryCard({
  title,
  value,
  icon,
  status = "safe",
  description,
}: SummaryCardProps): ReactElement {
  const statusColors = {
    safe: "text-green-600 bg-green-50 border-green-100",
    warning: "text-amber-600 bg-amber-50 border-amber-100",
    danger: "text-red-600 bg-red-50 border-red-100",
  };

  return (
    <div
      className={`bg-white rounded-lg shadow-sm border p-4 transition-shadow hover:shadow-md ${statusColors[status]}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            {title}
          </p>
          <h3 className="text-lg font-semibold text-gray-800 mt-1">{value}</h3>
          {description && (
            <p className="text-xs text-gray-500 mt-1">{description}</p>
          )}
        </div>
        <div className="text-2xl opacity-70">{icon}</div>
      </div>
    </div>
  );
}
