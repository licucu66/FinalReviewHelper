import re
from pathlib import Path

from docx import Document


CHAPTER_PATTERN = re.compile(r"^第.+章")
SECTION_PATTERN = re.compile(r"^[（(][一二三四五六七八九十百零\d]+[)）]\s*(.+)$")


def _normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.replace("\u3000", " ")).strip()


def _extract_section_title(text: str) -> str | None:
    match = SECTION_PATTERN.match(text)
    if match:
        return match.group(1).strip()

    if text in {"名词解释", "单元"}:
        return text

    if len(text) <= 16 and text.endswith(("解释", "单元", "题")) and "----" not in text:
        return text

    return None


def parse_docx(file_path: str | Path) -> list[dict]:
    document = Document(str(file_path))
    chapters: list[dict] = []
    current_chapter: dict | None = None
    current_section = ""
    pending_term: str | None = None
    pending_definition_parts: list[str] = []

    def flush_pending_question() -> None:
        nonlocal pending_term, pending_definition_parts
        if current_chapter is None or pending_term is None:
            pending_term = None
            pending_definition_parts = []
            return

        definition = " ".join(part for part in pending_definition_parts if part).strip()
        if definition:
            current_chapter["questions"].append(
                {
                    "section": current_section,
                    "term": pending_term.strip(),
                    "definition": definition,
                }
            )
        pending_term = None
        pending_definition_parts = []

    for paragraph in document.paragraphs:
        text = _normalize_text(paragraph.text)
        if not text:
            continue

        if CHAPTER_PATTERN.match(text):
            flush_pending_question()
            current_chapter = {"title": text, "questions": []}
            chapters.append(current_chapter)
            current_section = ""
            continue

        if current_chapter is None:
            continue

        section_title = _extract_section_title(text)
        if section_title:
            flush_pending_question()
            current_section = section_title
            continue

        if "----" in text:
            flush_pending_question()
            term, definition = text.split("----", 1)
            pending_term = term.strip()
            pending_definition_parts = [definition.strip()]
            continue

        if pending_term is not None:
            pending_definition_parts.append(text)

    flush_pending_question()
    return [chapter for chapter in chapters if chapter["questions"]]
