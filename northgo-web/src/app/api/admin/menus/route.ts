import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/require-admin";
import {
  createSiteMenu,
  listSiteMenus,
  menuKinds,
  reorderSiteMenus,
} from "@/lib/site-menus";

const labelsSchema = z.object({
  "zh-tw": z.string().min(1).max(80),
  en: z.string().max(80).optional(),
  ja: z.string().max(80).optional(),
  vi: z.string().max(80).optional(),
});

const writeSchema = z.object({
  parentId: z.string().max(80).nullable().optional(),
  kind: z.enum(menuKinds).optional(),
  href: z.string().max(200).optional(),
  labels: labelsSchema,
  visible: z.boolean().optional(),
});

const reorderSchema = z.object({
  parentId: z.string().max(80).nullable(),
  ids: z.array(z.string().min(1).max(80)).min(1),
});

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  try {
    const items = await listSiteMenus();
    return NextResponse.json({ items });
  } catch (err) {
    const message = err instanceof Error ? err.message : "讀取選單失敗";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const reorder = reorderSchema.safeParse(json);
  if (reorder.success && !("labels" in (json as object))) {
    try {
      const items = await reorderSiteMenus(reorder.data.parentId, reorder.data.ids);
      return NextResponse.json({ items });
    } catch (err) {
      const message = err instanceof Error ? err.message : "排序失敗";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  const parsed = writeSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "請填寫繁中名稱，並檢查路徑。" }, { status: 400 });
  }

  try {
    const item = await createSiteMenu(parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "建立失敗";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
