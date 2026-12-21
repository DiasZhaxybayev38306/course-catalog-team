"""The PDF of a completion certificate, drawn by the server with fpdf2.

It holds the student's name, the course and the date, plus the code and the
address of the public page, where anyone can check that it is genuine. Names may
be in any script: DejaVu Sans (installed in the image) covers Latin and Cyrillic;
without it the built-in Helvetica is used and other characters become "?".
"""

from datetime import datetime
from pathlib import Path

from fpdf import FPDF

from config import settings

FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")
BLUE = (37, 99, 235)
INK = (15, 23, 42)
MUTED = (100, 116, 139)


class CertificatePDF(FPDF):
    def __init__(self) -> None:
        super().__init__(orientation="landscape", format="A4")
        self.set_auto_page_break(False)
        regular, bold = FONT_DIR / "DejaVuSans.ttf", FONT_DIR / "DejaVuSans-Bold.ttf"
        self.has_unicode_font = regular.is_file() and bold.is_file()
        if self.has_unicode_font:
            self.add_font("DejaVu", "", str(regular))
            self.add_font("DejaVu", "B", str(bold))
            self.font_name = "DejaVu"
        else:
            self.font_name = "Helvetica"

    def line_of(self, text: str, size: int, style: str = "", color=INK, height: float = 0) -> None:
        if not self.has_unicode_font:
            text = text.encode("latin-1", "replace").decode("latin-1")
        self.set_font(self.font_name, style, size)
        self.set_text_color(*color)
        self.multi_cell(0, height or size * 0.55, text, align="C", new_x="LMARGIN", new_y="NEXT")


def render(student_name: str, course_title: str, issued_at: datetime, code: str) -> bytes:
    pdf = CertificatePDF()
    pdf.set_title(f"Certificate: {course_title}")
    pdf.set_author("Course Catalog")
    pdf.set_margins(30, 20, 30)
    pdf.add_page()

    # a double frame around the page
    pdf.set_draw_color(*BLUE)
    pdf.set_line_width(1.2)
    pdf.rect(10, 10, pdf.w - 20, pdf.h - 20)
    pdf.set_line_width(0.3)
    pdf.rect(14, 14, pdf.w - 28, pdf.h - 28)

    pdf.set_y(32)
    pdf.line_of("COURSE CATALOG", 12, "B", BLUE)
    pdf.ln(6)
    pdf.line_of("Certificate of Completion", 34, "B")
    pdf.ln(10)
    pdf.line_of("This certifies that", 14, color=MUTED)
    pdf.ln(4)
    pdf.line_of(student_name, 30, "B", BLUE)
    pdf.ln(6)
    pdf.line_of("has successfully completed every lesson of the course", 14, color=MUTED)
    pdf.ln(4)
    pdf.line_of(course_title, 22, "B")
    pdf.ln(8)
    pdf.line_of(f"Issued on {issued_at:%d %B %Y}", 13, color=MUTED)

    pdf.set_y(pdf.h - 38)
    pdf.line_of(f"Certificate code: {code}", 10, color=MUTED)
    pdf.line_of(f"Verify at {settings.frontend_origin}/certificates/{code}", 10, color=MUTED)
    return bytes(pdf.output())
