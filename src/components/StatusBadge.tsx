import { RequestStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const CONFIG: Record<RequestStatus, { label: string; className: string }> = {
  pending: { label: "Pending", className: "status-pending" },
  approved: { label: "Approved", className: "status-approved" },
  rejected: { label: "Rejected", className: "status-rejected" },
  info_requested: { label: "Info Requested", className: "status-info" },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const config = CONFIG[status] || { label: status, className: "status-unknown" };
  const { label, className } = config;
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold", className)}>
      {label}
    </span>
  );
}
