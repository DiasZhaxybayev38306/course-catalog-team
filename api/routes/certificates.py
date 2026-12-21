"""Completion certificates (extra feature): the owner, the public page, the admin."""

from typing import Annotated

from fastapi import APIRouter, Path, Response

import certificate_pdf
import services
from auth import AdminUser, CurrentUser, SessionDep
from problem import errors
from schemas import CertificateAdminOut, CertificatePublicOut, MyCertificateOut

router = APIRouter(tags=["certificates"])

# secrets.token_urlsafe(16): 22 characters of A-Z a-z 0-9 - _
Code = Annotated[str, Path(pattern=r"^[A-Za-z0-9_-]{22}$")]


@router.get(
    "/me/certificates",
    response_model=list[MyCertificateOut],
    summary="The current student's certificates (revoked ones included)",
    responses=errors("401"),
)
def my_certificates(db: SessionDep, user: CurrentUser):
    return services.my_certificates(db, user)


@router.post(
    "/courses/{course_id}/certificate",
    response_model=MyCertificateOut,
    summary="Get the certificate of a completed course (an enrolled student)",
    responses=errors("401", "403", "404 course-not-found", "409 course-not-completed"),
)
def claim_certificate(course_id: str, db: SessionDep, user: CurrentUser):
    # normally issued already, by the last completion mark; this is idempotent
    return services.claim_certificate(db, user, course_id)


@router.get(
    "/certificates/{code}",
    response_model=CertificatePublicOut,
    summary="A certificate's public page: only the name, the course and the date (for everyone)",
    responses=errors("404 certificate-not-found", "422"),
)
def public_certificate(code: Code, db: SessionDep):
    return services.public_certificate(db, code)


@router.get(
    "/certificates/{code}/pdf",
    response_class=Response,
    summary="The certificate as a PDF made by the server (for everyone with the code)",
    responses={
        200: {"content": {"application/pdf": {}}, "description": "The PDF file"},
        **errors("404 certificate-not-found", "422"),
    },
)
def certificate_file(code: Code, db: SessionDep):
    row = services.public_certificate(db, code)
    pdf = certificate_pdf.render(row.student_name, row.course_title, row.issued_at, row.code)
    return Response(
        pdf,
        media_type="application/pdf",
        headers={
            # the code has only URL-safe characters: safe in a file name
            "Content-Disposition": f'attachment; filename="certificate-{row.code}.pdf"',
            "Cache-Control": "no-store",
        },
    )


@router.get(
    "/certificates",
    response_model=list[CertificateAdminOut],
    summary="All certificates (admin)",
    responses=errors("401", "403"),
)
def all_certificates(db: SessionDep, _: AdminUser):
    return services.all_certificates(db)


@router.post(
    "/certificates/{code}/revoke",
    response_model=CertificateAdminOut,
    summary="Revoke a certificate (admin); it can't be issued again",
    responses=errors("401", "403", "404 certificate-not-found", "422"),
)
def revoke_certificate(code: Code, db: SessionDep, _: AdminUser):
    return services.revoke_certificate(db, code)
