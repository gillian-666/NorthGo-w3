import { NextResponse } from "next/server";
import { getAdminSession, type AdminSession } from "@/lib/admin-auth";
import {
  adminRoleLabel,
  canManageUsers,
  ensureBootstrapOwner,
  resolveActorRole,
  type AdminRole,
} from "@/lib/admin-users";

async function resolveSessionRole(session: AdminSession): Promise<AdminRole> {
  await ensureBootstrapOwner();
  return resolveActorRole(session.u);
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) {
    return {
      session: null as AdminSession | null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const role = await resolveSessionRole(session);
  return {
    session: { ...session, role, id: session.id },
    error: null,
  };
}

export async function requireUserManager() {
  const result = await requireAdmin();
  if (result.error) return result;

  const role = (result.session?.role || "editor") as AdminRole;
  if (!canManageUsers(role)) {
    return {
      session: result.session,
      error: NextResponse.json(
        { error: `${adminRoleLabel(role)}不得修改其他成員資料，也不得新增管理者` },
        { status: 403 },
      ),
    };
  }

  return result;
}
