import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { certificateDate, getPublicCertificate } from "@/lib/certificates";

// public, but not for search engines: a person shares the link on purpose
export async function generateMetadata({
  params,
}: PageProps<"/certificates/[code]">): Promise<Metadata> {
  const certificate = await getPublicCertificate((await params).code);
  return {
    title: certificate ? `Certificate: ${certificate.courseTitle}` : "Certificate not found",
    robots: { index: false, follow: false },
  };
}

/** The public page of a certificate: only the name, the course and the date. */
export default async function CertificatePage({ params }: PageProps<"/certificates/[code]">) {
  const { code } = await params;
  const certificate = await getPublicCertificate(code);
  // an unknown or revoked code: the same 404 as any missing page
  if (!certificate) notFound();

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="surface flex flex-col items-center gap-5 border-2 border-primary/30 px-6 py-12 text-center sm:px-12">
        <span className="grid size-14 place-items-center rounded-full bg-secondary text-primary">
          <ShieldCheck aria-hidden className="size-7" strokeWidth={1.5} />
        </span>
        <p className="eyebrow">Certificate of completion</p>
        <p className="text-muted-foreground">This certifies that</p>
        {/* user text is rendered as text, never as HTML (SEC-05) */}
        <h1 className="text-3xl font-bold text-primary sm:text-4xl">{certificate.studentName}</h1>
        <p className="text-muted-foreground">has successfully completed every lesson of the course</p>
        <p className="text-2xl font-semibold">{certificate.courseTitle}</p>
        <p className="text-sm text-muted-foreground">
          Issued on{" "}
          <time dateTime={certificate.issuedAt}>
            {certificateDate.format(new Date(certificate.issuedAt))}
          </time>
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          This page is the proof: a certificate that has been revoked is no longer shown here.
        </p>
        <a
          href={`/certificates/${code}/pdf`}
          className={buttonVariants({ size: "lg" })}
          download
        >
          <Download aria-hidden />
          Download PDF
        </a>
      </div>
    </article>
  );
}
