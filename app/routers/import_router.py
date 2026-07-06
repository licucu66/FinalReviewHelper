from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.database import clear_all_data, get_connection, insert_chapter, insert_question
from app.models import ChapterImportSummary, ImportResponse
from app.parser import parse_docx


router = APIRouter(tags=["import"])


@router.post("/import", response_model=ImportResponse)
async def import_questions(file: UploadFile = File(...)) -> ImportResponse:
    if not file.filename or not file.filename.lower().endswith(".docx"):
        raise HTTPException(status_code=400, detail="只支持导入 .docx 文件。")

    suffix = Path(file.filename).suffix or ".docx"
    with NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
        temp_file.write(await file.read())
        temp_path = Path(temp_file.name)

    try:
        parsed_chapters = parse_docx(temp_path)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=f"题库解析失败：{exc}") from exc
    finally:
        temp_path.unlink(missing_ok=True)

    if not parsed_chapters:
        raise HTTPException(status_code=400, detail="未解析到有效章节或题目。")

    chapter_summaries: list[ChapterImportSummary] = []
    questions_count = 0

    with get_connection() as connection:
        clear_all_data(connection)
        for sort_order, chapter in enumerate(parsed_chapters, start=1):
            chapter_id = insert_chapter(connection, chapter["title"], sort_order)
            question_count = 0
            for question in chapter["questions"]:
                insert_question(
                    connection=connection,
                    chapter_id=chapter_id,
                    section=question["section"],
                    term=question["term"],
                    definition=question["definition"],
                )
                question_count += 1
            chapter_summaries.append(
                ChapterImportSummary(title=chapter["title"], count=question_count)
            )
            questions_count += question_count
        connection.commit()

    return ImportResponse(
        success=True,
        chapters_count=len(chapter_summaries),
        questions_count=questions_count,
        chapters=chapter_summaries,
    )
