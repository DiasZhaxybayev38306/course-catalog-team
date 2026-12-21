"use server";

import { redirect } from "next/navigation";
import { apiFetch, problemCode, type Problem } from "@/lib/api";
import { sessionToken } from "@/lib/dal";
import { isCertificateCode } from "@/lib/certificates";
import { loginUrl } from "@/lib/next-path";

export type CertificateResult = { ok: true; code: string } | { ok: false; error: string };

/** A student who has completed the course gets (or reads again) the certificate. */
export async function claimCertificate(courseId: string): Promise<CertificateResult> {
  const here = `/courses/${encodeURIComponent(courseId)}`;
  const session = await sessionToken();
  if (!session) redirect(loginUrl(here, "expired"));
  const res = await apiFetch(`/courses/${encodeURIComponent(courseId)}/certificate`, {
    method: "POST",
    token: session.token,
  });
  if (res.status === 401) redirect(loginUrl(here, "expired"));
  if (!res.ok) {
    const problem = (await res.json().catch(() => null)) as Problem | null;
    if (problem && problemCode(problem) === "course-not-completed") {
      return { ok: false, error: "Complete every lesson of the course first." };
    }
    if (res.status === 403) return { ok: false, error: "Enroll in the course to get a certificate." };
    return { ok: false, error: "Could not issue the certificate. Try again." };
  }
  return { ok: true, code: ((await res.json()) as { code: string }).code };
}

/** The administrator revokes a certificate; the API checks the role again. */
export async function revokeCertificate(code: string): Promise<CertificateResult> {
  const session = await sessionToken();
  if (!session) redirect(loginUrl("/admin/certificates", "expired"));
  if (!isCertificateCode(code)) return { ok: false, error: "There is no such certificate." };
  const res = await apiFetch(`/certificates/${code}/revoke`, { method: "POST", token: session.token });
  if (res.status === 401) redirect(loginUrl("/admin/certificates", "expired"));
  if (res.status === 403) return { ok: false, error: "Only the administrator can revoke certificates." };
  if (res.status === 404) return { ok: false, error: "There is no such certificate." };
  if (!res.ok) return { ok: false, error: "Could not revoke the certificate. Try again." };
  return { ok: true, code };
}
