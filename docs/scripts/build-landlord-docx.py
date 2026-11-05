"""Generate the landlord guide from its Markdown source.

Usage: python docs/scripts/build-landlord-docx.py
Dependency: python-docx (install in a dedicated virtual environment).
"""
from pathlib import Path
import re

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "docs/backend/08-landlord-listings.md"
OUTPUT = SOURCE.with_suffix(".docx")


def add_inline(paragraph, text):
    """Retain emphasis, code and visible link targets in the portable Word file."""
    for part in re.split(r"(\*\*.*?\*\*|`[^`]+`|\[[^]]+\]\([^)]+\))", text):
        if part.startswith("**") and part.endswith("**"):
            paragraph.add_run(part[2:-2]).bold = True
        elif part.startswith("`") and part.endswith("`"):
            run = paragraph.add_run(part[1:-1])
            run.font.name = "Courier New"
            run.font.size = Pt(9)
        elif match := re.fullmatch(r"\[([^]]+)\]\(([^)]+)\)", part):
            label, target = match.groups()
            paragraph.add_run(f"{label} ({target})")
        else:
            paragraph.add_run(part)


def make_document():
    doc = Document()
    section = doc.sections[0]
    section.page_height, section.page_width = Cm(29.7), Cm(21)
    section.top_margin = section.bottom_margin = Cm(1.8)
    section.left_margin = section.right_margin = Cm(2)
    normal = doc.styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(10)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.1
    for name in ("Title", "Heading 1", "Heading 2", "Heading 3"):
        doc.styles[name].font.name = "Arial"
        doc.styles[name].font.color.rgb = RGBColor.from_string("17324D")
    code = doc.styles.add_style("Dwell Code", 1)
    code.font.name = "Courier New"
    code.font.size = Pt(8)
    code.paragraph_format.space_after = Pt(0)
    code.paragraph_format.line_spacing = 1.0
    footer = section.footer.paragraphs[0]
    footer.alignment = 2
    footer.add_run("Dwell | Luồng một bucket R2 | Trang ")
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    footer._p.append(field)
    doc.core_properties.title = "Dwell - Luồng đăng tin và media R2 một bucket"
    doc.core_properties.subject = "Phương án đã duyệt, cấu hình, vận hành và kiểm thử"
    doc.core_properties.author = "Dwell"
    doc.core_properties.comments = "Generated from docs/backend/08-landlord-listings.md"

    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    index = 0
    in_code = False
    while index < len(lines):
        line = lines[index]
        if line.startswith("```"):
            in_code = not in_code
            if not in_code:
                doc.add_paragraph().paragraph_format.space_after = Pt(2)
            index += 1
            continue
        if in_code:
            doc.add_paragraph(line, style="Dwell Code")
        elif not line.strip():
            pass
        elif line.startswith("|"):
            rows = []
            while index < len(lines) and lines[index].startswith("|"):
                row = [cell.strip() for cell in lines[index].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-+:?", cell) for cell in row):
                    rows.append(row)
                index += 1
            table = doc.add_table(rows=0, cols=len(rows[0]))
            table.style = "Light Shading Accent 1"
            for number, values in enumerate(rows):
                cells = table.add_row().cells
                for cell, value in zip(cells, values):
                    add_inline(cell.paragraphs[0], value)
                if number == 0:
                    repeat = OxmlElement("w:tblHeader")
                    table.rows[-1]._tr.get_or_add_trPr().append(repeat)
                together = OxmlElement("w:cantSplit")
                table.rows[-1]._tr.get_or_add_trPr().append(together)
            doc.add_paragraph().paragraph_format.space_after = Pt(2)
            continue
        elif match := re.match(r"^(#{1,4})\s+(.*)$", line):
            level, title = match.groups()
            paragraph = doc.add_paragraph(style="Title" if len(level) == 1 else f"Heading {len(level)-1}")
            add_inline(paragraph, title)
        elif line.startswith("- "):
            add_inline(doc.add_paragraph(style="List Bullet"), line[2:])
        elif match := re.match(r"^\d+\.\s+(.*)$", line):
            add_inline(doc.add_paragraph(style="List Number"), match.group(1))
        else:
            add_inline(doc.add_paragraph(), line)
        index += 1
    doc.save(OUTPUT)
    # Re-open to validate that a complete, readable OOXML file was written.
    check = Document(OUTPUT)
    assert len(check.paragraphs) > 40 and len(check.tables) > 0
    assert "Luồng đăng tin" in check.paragraphs[0].text
    print(f"Generated {OUTPUT.relative_to(ROOT)} ({len(check.paragraphs)} paragraphs, {len(check.tables)} tables)")


if __name__ == "__main__":
    make_document()
