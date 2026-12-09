import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AdminFrame } from "@/components/admin/AdminNav";
import { getAdminSession } from "@/lib/admin-auth";
import {
  adminRoleLabel,
  ensureBootstrapOwner,
  getAdminUserByUsername,
  resolveActorRole,
} from "@/lib/admin-users";
import { getAppVersion } from "@/lib/version";

async function resolveRole(username: string) {
  await ensureBootstrapOwner();
  return resolveActorRole(username);
}

export default async function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const role = await resolveRole(session.u);
  const actor = await getAdminUserByUsername(session.u);
  const version = getAppVersion();
  const roleLabel = adminRoleLabel(role);
  const displayName = actor?.displayName || session.u;
  const initial = (displayName || "?").slice(0, 1).toUpperCase();

  return (
    <AdminFrame
      role={role}
      roleLabel={roleLabel}
      username={session.u}
      displayName={displayName}
      version={version}
      initial={initial}
    >
      {children}
    </AdminFrame>
  );
}
