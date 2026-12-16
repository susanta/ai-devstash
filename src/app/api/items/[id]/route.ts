import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getItemDetail } from "@/lib/db/items";

/** Full item detail for the item drawer. Only the signed-in user's own items are returned. */
export async function GET(_request: Request, { params }: RouteContext<"/api/items/[id]">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const item = await getItemDetail(userId, id);
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    return NextResponse.json(item);
  } catch (error) {
    console.error("Failed to load item", error);
    return NextResponse.json({ error: "Failed to load item" }, { status: 500 });
  }
}
