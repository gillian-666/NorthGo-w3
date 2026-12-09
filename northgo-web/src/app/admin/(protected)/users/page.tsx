import { redirect } from "next/navigation";
import { AdminUserManager } from "@/components/admin/AdminUserManager";
import { getAdminSession } from "@/lib/admin-auth";
import {
  canManageUsers,
  ensureBootstrapOwner,
  getAdminUserByUsername,
  isSameAdminUser,
  listAdminUsers,
  resolveActorRole,
  toPublicUser,
} from "@/lib/admin-users";

export default async function AdminUsersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  await ensureBootstrapOwner();
  const actorUser = await getAdminUserByUsername(session.u);
  const role = await resolveActorRole(session.u);
  const manage = canManageUsers(role);
  const actor = {
    id: session.id || actorUser?.id,
    username: session.u,
    role,
  };
  const items = (await listAdminUsers())
    .map(toPublicUser)
    .filter((item) => manage || isSameAdminUser(actor, item));
  if (!manage && items.length === 0) redirect("/admin");

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-semibold tracking-[0.18em] text-[color:var(--navy-mid)] uppercase">
          {manage ? "Team" : "Profile"}
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[color:var(--navy)] sm:text-3xl">
          {manage ? "使用者管理" : "我的資料"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[color:var(--muted-ink)]">
          {manage
            ? "建立與維護後台帳號，支援擁有者、管理員、客服與業務四種角色，讓團隊可同時登入協作。"
            : "可以更新自己的名稱、Email、頭像與密碼。不能變更角色或狀態，也不能修改其他成員。"}
        </p>
      </div>

      <AdminUserManager
        initialItems={items}
        actor={actor}
        selfOnly={!manage}
      />
    </div>
  );
}
