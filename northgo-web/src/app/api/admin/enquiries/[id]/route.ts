import { NextResponse } from "next/server";
import { z } from "zod";
import {
  allowedEnquiryStatus,
  canAccessEnquiry,
  canAssignEnquiry,
  canDeleteEnquiry,
  canEditEnquiryDetails,
} from "@/lib/admin-permissions";
import {
  adminRoleLabel,
  getAdminUserByUsername,
  type AdminRole,
} from "@/lib/admin-users";
import {
  deleteEnquiry,
  enquiryStatuses,
  getEnquiry,
  updateEnquiry,
  type EnquiryUpdateInput,
} from "@/lib/enquiries";
import { requireAdmin } from "@/lib/require-admin";

type Props = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  company: z.string().min(1).max(160).optional(),
  email: z.string().email().max(160).optional(),
  phone: z.string().max(60).optional().or(z.literal("")),
  service: z.string().max(80).optional().or(z.literal("")),
  tradeLane: z.string().max(200).optional().or(z.literal("")),
  message: z.string().min(1).max(5000).optional(),
  status: z.enum(enquiryStatuses).optional(),
  notes: z.string().max(5000).optional(),
  handlerUsername: z.string().max(80).optional().or(z.literal("")),
});

export async function GET(_request: Request, { params }: Props) {
  const { error, session } = await requireAdmin();
  if (error || !session) {
    return error ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.role || "editor") as AdminRole;
  const { id } = await params;
  const item = await getEnquiry(id);
  if (!item || !canAccessEnquiry(role, session.u, item)) {
    return NextResponse.json({ error: "找不到這筆詢問" }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function PATCH(request: Request, { params }: Props) {
  const { error, session } = await requireAdmin();
  if (error || !session) {
    return error ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.role || "editor") as AdminRole;
  const { id } = await params;
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const current = await getEnquiry(id);
  if (!current || !canAccessEnquiry(role, session.u, current)) {
    return NextResponse.json({ error: "找不到這筆詢問" }, { status: 404 });
  }

  const data = parsed.data;
  if (
    data.status &&
    !allowedEnquiryStatus(role, data.status, current.status)
  ) {
    return NextResponse.json(
      { error: `${adminRoleLabel(role)}只能把詢問狀態改成處理中` },
      { status: 403 },
    );
  }

  const patch: EnquiryUpdateInput = {};
  if (canEditEnquiryDetails(role)) {
    if (data.name !== undefined) patch.name = data.name;
    if (data.company !== undefined) patch.company = data.company;
    if (data.email !== undefined) patch.email = data.email;
    if (data.phone !== undefined) patch.phone = data.phone || undefined;
    if (data.service !== undefined) patch.service = data.service || undefined;
    if (data.tradeLane !== undefined) patch.tradeLane = data.tradeLane || undefined;
    if (data.message !== undefined) patch.message = data.message;
  }
  if (data.status !== undefined) patch.status = data.status;
  if (data.notes !== undefined) patch.notes = data.notes;

  if (canAssignEnquiry(role) && data.handlerUsername !== undefined) {
    const handler = data.handlerUsername.trim().toLowerCase();
    if (!handler) {
      patch.handlerUsername = "";
    } else {
      const user = await getAdminUserByUsername(handler);
      if (!user) {
        return NextResponse.json({ error: "找不到這位負責人" }, { status: 400 });
      }
      patch.handlerUsername = user.username;
    }
  }

  const item = await updateEnquiry(id, patch);
  if (!item) {
    return NextResponse.json({ error: "找不到這筆詢問" }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function DELETE(_request: Request, { params }: Props) {
  const { error, session } = await requireAdmin();
  if (error || !session) {
    return error ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.role || "editor") as AdminRole;
  if (!canDeleteEnquiry(role)) {
    return NextResponse.json(
      { error: `${adminRoleLabel(role)}不能刪除詢問` },
      { status: 403 },
    );
  }

  const { id } = await params;
  const ok = await deleteEnquiry(id);
  if (!ok) {
    return NextResponse.json({ error: "找不到這筆詢問" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
