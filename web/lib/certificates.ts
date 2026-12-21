import "server-only";
import { apiFetch, apiJson } from "@/lib/api";

/** The owner's view of a certificate (GET /me/certificates). */
export type MyCertificate = {
  code: string;
  courseId: string;
  courseTitle: string;
  issuedAt: string;
  revokedAt: string | null;
};

/** What the public page may show: the name, the course and the date only. */
export type PublicCertificate = {
  studentName: string;
  courseTitle: string;
  issuedAt: string;
};

export type AdminCertificate = MyCertificate & { studentName: string; studentEmail: string };

/** secrets.token_urlsafe(16): 22 URL-safe characters. */
export function isCertificateCode(code: string): boolean {
  return /^[A-Za-z0-9_-]{22}$/.test(code);
}

export const certificateDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" });

/** The signed-in student's certificates, revoked ones included. */
export async function getMyCertificates(token: string): Promise<MyCertificate[]> {
  return apiJson<MyCertificate[]>("/me/certificates", { token });
}

/** The public view, or null when the code is unknown or the certificate is revoked. */
export async function getPublicCertificate(code: string): Promise<PublicCertificate | null> {
  if (!isCertificateCode(code)) return null;
  const res = await apiFetch(`/certificates/${code}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return (await res.json()) as PublicCertificate;
}
