from datetime import date

from fastapi import APIRouter, HTTPException, Query

from app.database import get_connection
from app.models import (
    AnswerResult,
    ChaptersResponse,
    ChapterItem,
    QuestionItem,
    QuestionsResponse,
    SubmitRequest,
    SubmitResponse,
)


router = APIRouter(tags=["quiz"])


@router.get("/chapters", response_model=ChaptersResponse)
def get_chapters() -> ChaptersResponse:
    with get_connection() as connection:
        chapter_rows = connection.execute(
            """
            SELECT c.id, c.title, COUNT(q.id) AS question_count
            FROM chapters c
            LEFT JOIN questions q ON q.chapter_id = c.id
            GROUP BY c.id, c.title
            ORDER BY c.sort_order, c.id
            """
        ).fetchall()
        section_rows = connection.execute(
            """
            SELECT DISTINCT section
            FROM questions
            WHERE TRIM(section) <> ''
            ORDER BY section
            """
        ).fetchall()

    return ChaptersResponse(
        chapters=[ChapterItem(**row) for row in chapter_rows],
        sections=[row["section"] for row in section_rows],
    )


@router.get("/questions", response_model=QuestionsResponse)
def get_questions(
    chapter_id: int = Query(default=0),
    section: str = Query(default=""),
    limit: int = Query(default=5),
    mode: str = Query(default="all"),
    offset: int = Query(default=0),
) -> QuestionsResponse:
    if limit not in {0, 3, 5, 10}:
        raise HTTPException(status_code=400, detail="limit 仅支持 0、3、5、10。")
    if mode not in {"all", "wrong"}:
        raise HTTPException(status_code=400, detail="mode 仅支持 all 或 wrong。")

    conditions: list[str] = []
    parameters: list[object] = []

    if chapter_id > 0:
        conditions.append("q.chapter_id = ?")
        parameters.append(chapter_id)
    if section.strip():
        conditions.append("q.section = ?")
        parameters.append(section.strip())
    if mode == "wrong":
        conditions.append("q.wrong_count > 0")

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    base_sql = f"""
        FROM questions q
        JOIN chapters c ON c.id = q.chapter_id
        {where_clause}
    """

    with get_connection() as connection:
        total_row = connection.execute(
            f"SELECT COUNT(*) AS total {base_sql}", parameters
        ).fetchone()
        total = int(total_row["total"]) if total_row else 0

        query = f"""
            SELECT q.id, c.title AS chapter_title, q.section, q.term, q.definition
            {base_sql}
            ORDER BY c.sort_order, q.id
        """
        query_parameters = list(parameters)
        if limit > 0:
            query += " LIMIT ? OFFSET ?"
            query_parameters.extend([limit, max(offset, 0)])

        rows = connection.execute(query, query_parameters).fetchall()

    has_more = limit > 0 and offset + len(rows) < total
    return QuestionsResponse(
        questions=[QuestionItem(**row) for row in rows],
        total=total,
        has_more=has_more,
    )


@router.post("/submit", response_model=SubmitResponse)
def submit_answers(payload: SubmitRequest) -> SubmitResponse:
    if not payload.answers:
        raise HTTPException(status_code=400, detail="answers 不能为空。")
    if len(payload.mapping) != len(payload.answers):
        raise HTTPException(status_code=400, detail="mapping 长度必须与答案数量一致。")
    if sorted(payload.mapping) != list(range(len(payload.answers))):
        raise HTTPException(status_code=400, detail="mapping 必须是当前题组的完整排列。")

    question_ids = [answer.question_id for answer in payload.answers]
    placeholders = ",".join("?" for _ in question_ids)

    with get_connection() as connection:
        rows = connection.execute(
            f"""
            SELECT q.id, q.term, q.definition, q.wrong_count, q.last_wrong_date
            FROM questions q
            WHERE q.id IN ({placeholders})
            """,
            question_ids,
        ).fetchall()
        question_map = {row["id"]: row for row in rows}

        if len(question_map) != len(question_ids):
            raise HTTPException(status_code=400, detail="存在无效 question_id。")

        ordered_questions = [question_map[question_id] for question_id in question_ids]
        definition_order = [ordered_questions[index]["definition"] for index in payload.mapping]
        today = date.today().isoformat()
        results: list[AnswerResult] = []
        correct_count = 0

        for question_index, answer in enumerate(payload.answers):
            question = ordered_questions[question_index]
            correct_position = payload.mapping.index(question_index)
            correct_index = correct_position + 1
            user_position = answer.user_answer - 1
            selected_valid = 0 <= user_position < len(payload.mapping)
            is_correct = selected_valid and payload.mapping[user_position] == question_index

            if is_correct:
                correct_count += 1
                connection.execute(
                    """
                    UPDATE questions
                    SET wrong_count = 0, last_wrong_date = ''
                    WHERE id = ?
                    """,
                    (answer.question_id,),
                )
            else:
                connection.execute(
                    """
                    UPDATE questions
                    SET wrong_count = wrong_count + 1, last_wrong_date = ?
                    WHERE id = ?
                    """,
                    (today, answer.question_id),
                )

            results.append(
                AnswerResult(
                    question_id=answer.question_id,
                    term=question["term"],
                    correct=is_correct,
                    correct_index=correct_index if not is_correct else None,
                    user_answer=answer.user_answer if not is_correct else None,
                    correct_definition=definition_order[correct_position],
                    user_answer_definition=definition_order[user_position]
                    if selected_valid
                    else None,
                )
            )

        connection.commit()

    total = len(payload.answers)
    accuracy = round((correct_count / total) * 100, 1) if total else 0.0
    return SubmitResponse(
        results=results,
        correct_count=correct_count,
        total=total,
        accuracy=accuracy,
    )
