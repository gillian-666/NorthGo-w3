import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/require-admin";
import { deleteSiteMenu, menuKinds, updateSiteMenu } from "@/lib/site-menus";

const labelsSchema = z.object({
  "zh-tw": z.string().min(1).max(80),
  en: z.string().max(80).optional(),
  ja: z.string().max(80).optional(),
  vi: z.string().max(80).optional(),
});

const updateSchema = z.object({
  parentId: z.string().max(80).nullable().optional(),
  kind: z.enum(menuKinds).optional(),
  href: z.string().max(200).optional(),
  labels: labelsSchema.optional(),
  visible: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await context.params;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "請檢查名稱與路徑。" }, { status: 400 });
  }

  try {
    const item = await updateSiteMenu(id, parsed.data);
    if (!item) return NextResponse.json({ error: "找不到這個選單項目" }, { status: 404 });
    return NextResponse.json({ item });
  } catch (err) {
    const message = err instanceof Error ? err.message : "更新失敗";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await context.params;
  const removed = await deleteSiteMenu(id);
  if (!removed) return NextResponse.json({ error: "找不到這個選單項目" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
