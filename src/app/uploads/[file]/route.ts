import { uploadedImagesUrl } from "../../../shared/image-folders";

/** Product photos from our own upload container, on our own address so the image optimizer can resize them. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  // Uploads are always named this way; anything else is never requested from storage.
  if (!/^[a-f0-9]{32}\.webp$/.test(file)) return new Response(null, { status: 404 });
  try {
    const response = await fetch(`${uploadedImagesUrl}${file}`, { redirect: "error", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return new Response(null, { status: response.status === 404 ? 404 : 502 });
    return new Response(await response.arrayBuffer(), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 502 }); }
}
