import { AdminEnquiryManager } from "@/components/admin/AdminEnquiryManager";
import { getAdminSession } from "@/lib/admin-auth";
import {
  canAssignEnquiry,
  canDeleteEnquiry,
  canEditEnquiryDetails,
  canViewAllEnquiries,
} from "@/lib/admin-permissions";
import {
  ensureBootstrapOwner,
  resolveActorRole,
  type AdminRole,
} from "@/lib/admin-users";
import { countEnquiriesByStatus, listEnquiries } from "@/lib/enquiries";

export default async function AdminEnquiriesPage() {
  await ensureBootstrapOwner();
  const session = await getAdminSession();
  const role = (
    session ? await resolveActorRole(session.u) : "editor"
  ) as AdminRole;
  const handlerUsername = canViewAllEnquiries(role) ? undefined : session?.u;
  const [items, counts] = await Promise.all([
    listEnquiries(200, { handlerUsername }),
    countEnquiriesByStatus(handlerUsername),
  ]);
  const intro =
    role === "editor"
      ? "你只能查看自己負責的詢問。狀態只能改成處理中，不能刪除。"
      : role === "sales"
        ? "你可以查看全部詢問，並更新狀態與備註。不能刪除詢問。"
        : "可查看全部詢問，更新狀態與備註，並刪除詢問。擁有者與管理員可指定負責人。";

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-semibold tracking-[0.18em] text-[color:var(--navy-mid)] uppercase">
          Inbox
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[color:var(--navy)] sm:text-3xl">
          客戶詢問
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[color:var(--muted-ink)]">
          {intro}
        </p>
      </div>

      <AdminEnquiryManager
        initialItems={items}
        counts={counts}
        notifyEmail={process.env.ENQUIRE_TO_EMAIL || ""}
        access={{
          canDelete: canDeleteEnquiry(role),
          canEditDetails: canEditEnquiryDetails(role),
          canAssign: canAssignEnquiry(role),
          limitStatus: role === "editor",
          showHandler: canViewAllEnquiries(role),
        }}
      />
    </div>
  );
}
