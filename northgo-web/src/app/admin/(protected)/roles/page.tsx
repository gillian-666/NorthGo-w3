import { getAdminSession } from "@/lib/admin-auth";
import {
  canManageUsers,
  countAdminUsersByRole,
  ensureBootstrapOwner,
  resolveActorRole,
  type AdminRole,
} from "@/lib/admin-users";

const roles: Array<{ id: AdminRole; label: string; summary: string }> = [
  {
    id: "owner",
    label: "擁有者",
    summary: "可看全部詢問、更改狀態與備註、刪除詢問，並管理全部帳號。系統至少保留一位擁有者。",
  },
  {
    id: "admin",
    label: "管理員",
    summary: "可看全部詢問、更改狀態與備註、刪除詢問，並管理帳號與角色。不能變更擁有者。",
  },
  {
    id: "sales",
    label: "業務",
    summary: "可看全部詢問，並更改狀態與備註。不能刪除詢問，也不能管理帳號與角色。",
  },
  {
    id: "editor",
    label: "客服",
    summary: "只能看自己負責的詢問，狀態只能改成處理中。不能刪除詢問，也不能管理帳號與角色。",
  },
];

const permissions: Array<{ label: string } & Record<AdminRole, string>> = [
  {
    label: "看詢問",
    owner: "全部",
    admin: "全部",
    sales: "全部",
    editor: "只看自己的",
  },
  {
    label: "改狀態和備註",
    owner: "可以",
    admin: "可以",
    sales: "可以",
    editor: "只能改成處理中",
  },
  {
    label: "刪詢問",
    owner: "可以",
    admin: "可以",
    sales: "不行",
    editor: "不行",
  },
  {
    label: "管帳號和角色",
    owner: "可以",
    admin: "可以",
    sales: "不行",
    editor: "不行",
  },
];

function cellClass(value: string) {
  return value === "不行" || value === "不可"
    ? "text-[color:var(--muted-ink)]"
    : "font-medium text-[color:var(--navy)]";
}

export default async function AdminRolesPage() {
  await ensureBootstrapOwner();
  const session = await getAdminSession();
  const role = session ? await resolveActorRole(session.u) : "editor";
  const current = roles.find((item) => item.id === role) ?? roles[3];
  const showCounts = canManageUsers(role);
  const counts = showCounts
    ? {
        owner: await countAdminUsersByRole("owner"),
        admin: await countAdminUsersByRole("admin"),
        editor: await countAdminUsersByRole("editor"),
        sales: await countAdminUsersByRole("sales"),
      }
    : null;

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-semibold tracking-[0.18em] text-[color:var(--navy-mid)] uppercase">
          Access
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[color:var(--navy)] sm:text-3xl">
          角色權限
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--muted-ink)]">
          你目前是{current.label}。詢問與帳號權限如下，由系統固定。管理員不能變更擁有者，最後一位擁有者不能被刪除或停用。
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {roles.map((item) => {
          const active = item.id === role;
          return (
            <section
              key={item.id}
              className={`rounded-2xl border bg-white p-5 shadow-[0_10px_30px_rgba(6,36,69,0.05)] ${
                active
                  ? "border-cyan ring-2 ring-cyan/50"
                  : "border-[color:var(--navy)]/8"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold text-[color:var(--navy)]">
                  {item.label}
                </h2>
                {active ? (
                  <span className="rounded-full bg-cyan/20 px-2.5 py-1 text-xs font-semibold text-[color:var(--navy)]">
                    你的角色
                  </span>
                ) : null}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[color:var(--muted-ink)]">
                {item.summary}
              </p>
              {counts ? (
                <p className="mt-4 text-sm font-semibold text-[color:var(--navy)]">
                  {counts[item.id]} 位
                </p>
              ) : null}
            </section>
          );
        })}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-[color:var(--navy)]/8 bg-white shadow-[0_10px_30px_rgba(6,36,69,0.05)]">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[color:var(--surface-soft)] text-[color:var(--muted-ink)]">
            <tr>
              <th className="px-4 py-3 font-semibold">動作</th>
              {roles.map((item) => (
                <th
                  key={item.id}
                  className={`px-4 py-3 font-semibold ${
                    item.id === role ? "text-[color:var(--navy)]" : ""
                  }`}
                >
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((item) => (
              <tr key={item.label} className="border-t border-[color:var(--navy)]/8">
                <th className="px-4 py-3 text-left font-medium text-[color:var(--navy)]">
                  {item.label}
                </th>
                {roles.map((column) => (
                  <td
                    key={column.id}
                    className={`px-4 py-3 ${cellClass(item[column.id])}`}
                  >
                    {item[column.id]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
