import type { AdminRole } from "@/lib/admin-users";
import type { EnquiryRecord, EnquiryStatus } from "@/lib/enquiries";

export function canViewAllEnquiries(role: AdminRole | undefined) {
  return role === "owner" || role === "admin" || role === "sales";
}

export function canDeleteEnquiry(role: AdminRole | undefined) {
  return role === "owner" || role === "admin";
}

export function canEditEnquiryDetails(role: AdminRole | undefined) {
  return role === "owner" || role === "admin";
}

export function canAssignEnquiry(role: AdminRole | undefined) {
  return role === "owner" || role === "admin";
}

export function canAccessEnquiry(
  role: AdminRole | undefined,
  actorUsername: string | undefined,
  item: Pick<EnquiryRecord, "handlerUsername">,
) {
  if (canViewAllEnquiries(role)) return true;
  const actor = actorUsername?.trim().toLowerCase();
  const handler = item.handlerUsername?.trim().toLowerCase();
  return Boolean(actor && handler && actor === handler);
}

export function allowedEnquiryStatus(
  role: AdminRole | undefined,
  nextStatus: EnquiryStatus,
  currentStatus?: EnquiryStatus,
) {
  if (role === "owner" || role === "admin" || role === "sales") return true;
  if (role !== "editor") return false;
  if (!currentStatus) return nextStatus === "new" || nextStatus === "in_progress";
  return nextStatus === currentStatus || nextStatus === "in_progress";
}
