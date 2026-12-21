"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Award, Download } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { claimCertificate } from "@/app/certificates/actions";

type Props = {
  courseId: string;
  /** the student's certificate for this course, if one has been issued */
  certificate: { code: string; revokedAt: string | null } | null;
};

/** On a completed course: the certificate's links, or the button that issues it. */
export function CertificateBlock({ courseId, certificate }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function claim() {
    setError(null);
    start(async () => {
      const result = await claimCertificate(courseId);
      if (!result.ok) return setError(result.error);
      router.refresh();
    });
  }

  if (certificate?.revokedAt) {
    return (
      <section aria-label="Certificate" className="surface flex items-center gap-4 p-5">
        <Award aria-hidden className="size-6 shrink-0 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Your certificate for this course was revoked by the administrator.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Certificate"
      className="surface flex flex-col gap-4 border-emerald-200 bg-emerald-50/60 p-5 sm:flex-row sm:items-center sm:gap-6"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
        <Award aria-hidden className="size-6" />
      </span>
      <div className="flex flex-1 flex-col gap-1">
        <p className="font-semibold">Course completed!</p>
        <p className="text-sm text-muted-foreground">
          {certificate
            ? "Your certificate is ready. Share its page or download it as a PDF."
            : "You have completed every lesson. Get your certificate of completion."}
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
      {certificate ? (
        <div className="flex flex-wrap gap-2">
          <Link href={`/certificates/${certificate.code}`} className={buttonVariants({ size: "lg" })}>
            <Award aria-hidden />
            View certificate
          </Link>
          <a
            href={`/certificates/${certificate.code}/pdf`}
            className={buttonVariants({ size: "lg", variant: "outline" })}
            download
          >
            <Download aria-hidden />
            PDF
          </a>
        </div>
      ) : (
        <Button size="lg" onClick={claim} disabled={pending} className="self-start sm:self-center">
          <Award aria-hidden />
          {pending ? "Issuing…" : "Get certificate"}
        </Button>
      )}
    </section>
  );
}
