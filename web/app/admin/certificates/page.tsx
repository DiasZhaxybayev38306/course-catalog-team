import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Forbidden } from "@/components/Forbidden";
import { Loading } from "@/components/Loading";
import { apiJson } from "@/lib/api";
import { certificateDate, type AdminCertificate } from "@/lib/certificates";
import { verifyAdmin } from "@/lib/dal";
import { RevokeCertificate } from "./RevokeCertificate";

export const metadata: Metadata = { title: "Certificates" };

export default async function AdminCertificatesPage() {
  // a guest goes to sign-in, a student sees "Insufficient permissions"
  const session = await verifyAdmin("/admin/certificates");
  if (!session) return <Forbidden />;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">Administration</p>
        <h1 className="text-3xl font-bold">Certificates</h1>
        <p className="max-w-xl text-muted-foreground">
          Every certificate of completion that has been issued. A revoked certificate no longer
          opens on its public page or as a PDF, and the student can&apos;t get it again.
        </p>
        <Link href="/admin/courses" className="link self-start text-sm">
          ← Manage courses
        </Link>
      </header>
      <Suspense fallback={<Loading label="Loading certificates…" />}>
        <CertificateTable token={session.token} />
      </Suspense>
    </div>
  );
}

async function CertificateTable({ token }: { token: string }) {
  const certificates = await apiJson<AdminCertificate[]>("/certificates", { token });
  if (certificates.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-input bg-card p-6 text-center text-muted-foreground">
        No certificates yet. A student gets one after completing every lesson of a course.
      </p>
    );
  }

  return (
    <section aria-labelledby="certificate-table" className="flex flex-col gap-4">
      <h2 id="certificate-table" className="section-title">
        All certificates ({certificates.length})
      </h2>
      <div className="surface relative overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/70 text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Student</th>
              <th scope="col" className="px-4 py-3 font-medium">Course</th>
              <th scope="col" className="px-4 py-3 font-medium">Issued</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {certificates.map((c) => (
              <tr key={c.code} className="align-top transition-colors hover:bg-accent/40">
                <td className="px-4 py-3">
                  {c.studentName}
                  <div className="mt-0.5 text-xs text-muted-foreground">{c.studentEmail}</div>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/courses/${encodeURIComponent(c.courseId)}`} className="link">
                    {c.courseTitle}
                  </Link>
                  <div className="mt-0.5 font-mono text-xs text-muted-foreground">{c.code}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {certificateDate.format(new Date(c.issuedAt))}
                </td>
                <td className="px-4 py-3">
                  {c.revokedAt ? (
                    <span className="chip bg-red-50 text-red-800">
                      revoked {certificateDate.format(new Date(c.revokedAt))}
                    </span>
                  ) : (
                    <span className="chip bg-emerald-50 text-emerald-800">valid</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {c.revokedAt ? (
                    <span className="text-xs text-muted-foreground">—</span>
                  ) : (
                    <div className="flex flex-wrap items-start gap-2">
                      <Link href={`/certificates/${c.code}`} className="link text-sm">
                        Open
                      </Link>
                      <RevokeCertificate code={c.code} name={c.studentName} />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
