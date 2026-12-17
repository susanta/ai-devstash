import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getItemFile } from "@/lib/db/items";
import { getFromR2 } from "@/lib/r2";
import { buildContentDisposition, getContentTypeForFileName } from "@/lib/uploads";

/**
 * Nothing in a served file may run or load anything: uploaded SVGs can carry scripts,
 * so even when opened directly they're sandboxed with no script or network access.
 */
const FILE_SECURITY_HEADERS = {
  "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "private, max-age=300",
};

/**
 * Streams one of the signed-in user's uploaded files from R2 through the app (no CORS, no public
 * bucket). Downloads by default; `?inline=1` shows images in place, e.g. the drawer preview.
 */
export async function GET(request: Request, { params }: RouteContext<"/api/items/[id]/download">) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const file = await getItemFile(userId, id);
    if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

    const object = await getFromR2(file.key);
    if (!object.Body) return NextResponse.json({ error: "File not found" }, { status: 404 });

    // The stored key's extension was validated on upload, so it decides how the file is served.
    const contentType = getContentTypeForFileName(file.key);
    const inline = new URL(request.url).searchParams.get("inline") === "1" && contentType.startsWith("image/");

    const headers = new Headers({
      ...FILE_SECURITY_HEADERS,
      "Content-Type": contentType,
      "Content-Disposition": buildContentDisposition(inline ? "inline" : "attachment", file.fileName),
    });
    if (object.ContentLength !== undefined) headers.set("Content-Length", String(object.ContentLength));

    return new Response(object.Body.transformToWebStream(), { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "NoSuchKey") {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    console.error("Failed to download file", error);
    return NextResponse.json({ error: "Failed to download file" }, { status: 500 });
  }
}
