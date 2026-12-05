import { ReactNode, ReactElement } from "react";

interface DashboardSectionProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export function DashboardSection({
  title,
  children,
  className = "",
}: DashboardSectionProps): ReactElement {
  return (
    <section className={`mb-6${className}`}>
      <h2 className="text-lg font-semibold text-gray-800 mb-4 px-1">{title}</h2>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        {children}
      </div>
    </section>
  );
}
