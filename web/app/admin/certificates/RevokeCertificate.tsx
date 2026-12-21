"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmButton } from "@/components/ConfirmButton";
import { revokeCertificate } from "@/app/certificates/actions";

/** Revocation with confirmation: the public page and the PDF stop working. */
export function RevokeCertificate({ code, name }: { code: string; name: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function revoke() {
    setError(null);
    start(async () => {
      const result = await revokeCertificate(code);
      if (!result.ok) return setError(result.error);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <ConfirmButton
        label="Revoke"
        question={`Revoke the certificate of ${name}?`}
        confirmLabel="Revoke"
        pending={pending}
        pendingLabel="Revoking…"
        onConfirm={revoke}
      />
      {error && (
        <p role="alert" className="max-w-xs text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
