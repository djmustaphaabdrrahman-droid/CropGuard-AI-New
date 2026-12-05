import { ReactElement } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon: ReactElement;
}

export function EmptyState({
  title,
  description,
  icon,
}: EmptyStateProps): ReactElement {
  return (
    <div className="flex flex-col items-center text-left py-12 px-4">
      <div className="text-4xl mb-4 opacity-50">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-600 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 max-w-md">{description}</p>
    </div>
  );
}
