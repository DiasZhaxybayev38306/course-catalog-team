import type { NextRequest } from "next/server";
import { apiUrl } from "@/lib/api";
import { isCertificateCode } from "@/lib/certificates";
import { problem } from "@/lib/route-guard";

// The PDF comes from this site, so the API address never reaches the browser.
// It is public like the certificate page: the 22-character code is the key.
export async function GET(_: NextRequest, ctx: RouteContext<"/certificates/[code]/pdf">) {
  const { code } = await ctx.params;
  if (!isCertificateCode(code)) return problem(404, "certificate-not-found", "Certificate not found");
  const upstream = await fetch(`${apiUrl()}/certificates/${code}/pdf`, { cache: "no-store" });
  if (upstream.status === 404) return problem(404, "certificate-not-found", "Certificate not found");
  if (!upstream.ok) return problem(502, "certificate-unavailable", "The PDF could not be made, try again");
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": upstream.headers.get("content-disposition") ?? "attachment",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
