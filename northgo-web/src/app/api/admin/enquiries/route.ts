import { NextResponse } from "next/server";
import { z } from "zod";
import { allowedEnquiryStatus } from "@/lib/admin-permissions";
import { adminRoleLabel, type AdminRole } from "@/lib/admin-users";
import {
  addEnquiry,
  enquiryStatuses,
  listEnquiries,
  type EnquiryStatus,
} from "@/lib/enquiries";
import { requireAdmin } from "@/lib/require-admin";

const createSchema = z.object({
  name: z.string().min(1).max(120),
  company: z.string().min(1).max(160),
  email: z.string().email().max(160),
  phone: z.string().max(60).optional().or(z.literal("")),
  service: z.string().max(80).optional().or(z.literal("")),
  tradeLane: z.string().max(200).optional().or(z.literal("")),
  message: z.string().min(1).max(5000),
  status: z.enum(enquiryStatuses).optional(),
  notes: z.string().max(5000).optional(),
});

export async function GET(request: Request) {
  const { error, session } = await requireAdmin();
  if (error || !session) {
    return error ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.role || "editor") as AdminRole;
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const status =
    statusParam && enquiryStatuses.includes(statusParam as EnquiryStatus)
      ? (statusParam as EnquiryStatus)
      : undefined;
  const handlerUsername = role === "editor" ? session.u : undefined;

  const items = await listEnquiries(200, { status, handlerUsername });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { error, session } = await requireAdmin();
  if (error || !session) {
    return error ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.role || "editor") as AdminRole;
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const data = parsed.data;
  const status = data.status || "new";
  if (!allowedEnquiryStatus(role, status)) {
    return NextResponse.json(
      { error: `${adminRoleLabel(role)}新增詢問時，狀態只能是新進或處理中` },
      { status: 403 },
    );
  }

  const item = await addEnquiry({
    name: data.name,
    company: data.company,
    email: data.email,
    phone: data.phone || undefined,
    service: data.service || undefined,
    tradeLane: data.tradeLane || undefined,
    message: data.message,
    delivery: "log",
    status,
    notes: data.notes || "",
    handlerUsername: role === "editor" ? session.u : undefined,
  });

  return NextResponse.json({ item }, { status: 201 });
}
