from fastapi import APIRouter, Query

from app.database import get_connection
from app.models import SearchResponse, StatsResponse, WrongQuestionItem


router = APIRouter(tags=["stats"])


@router.get("/stats", response_model=StatsResponse)
def get_stats() -> StatsResponse:
    with get_connection() as connection:
        total_questions = int(
            connection.execute("SELECT COUNT(*) AS total FROM questions").fetchone()["total"]
        )
        mastered_count = int(
            connection.execute(
                "SELECT COUNT(*) AS total FROM questions WHERE wrong_count = 0"
            ).fetchone()["total"]
        )
        wrong_questions_count = int(
            connection.execute(
                "SELECT COUNT(*) AS total FROM questions WHERE wrong_count > 0"
            ).fetchone()["total"]
        )
        chapter_stats_rows = connection.execute(
            """
            SELECT
                c.title,
                COUNT(q.id) AS total,
                SUM(CASE WHEN q.wrong_count > 0 THEN 1 ELSE 0 END) AS wrong
            FROM chapters c
            LEFT JOIN questions q ON q.chapter_id = c.id
            GROUP BY c.id, c.title
            ORDER BY c.sort_order, c.id
            """
        ).fetchall()

    chapter_stats: list[dict] = []
    for row in chapter_stats_rows:
        total = int(row["total"])
        wrong = int(row["wrong"] or 0)
        accuracy = round(((total - wrong) / total) * 100, 1) if total else 0.0
        chapter_stats.append(
            {
                "title": row["title"],
                "total": total,
                "wrong": wrong,
                "accuracy": accuracy,
            }
        )

    return StatsResponse(
        total_questions=total_questions,
        mastered_count=mastered_count,
        wrong_questions_count=wrong_questions_count,
        chapter_stats=chapter_stats,
    )


@router.get("/wrong-questions", response_model=list[WrongQuestionItem])
def get_wrong_questions() -> list[WrongQuestionItem]:
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                q.id,
                c.title AS chapter_title,
                q.section,
                q.term,
                q.definition,
                q.wrong_count,
                q.last_wrong_date
            FROM questions q
            JOIN chapters c ON c.id = q.chapter_id
            WHERE q.wrong_count > 0
            ORDER BY q.wrong_count DESC, c.sort_order, q.id
            """
        ).fetchall()
    return [WrongQuestionItem(**row) for row in rows]


@router.get("/search", response_model=SearchResponse)
def search_questions(q: str = Query(default="")) -> SearchResponse:
    keyword = q.strip()

    base_sql = """
        SELECT
            q.id,
            c.title AS chapter_title,
            q.section,
            q.term,
            q.definition,
            q.wrong_count,
            q.last_wrong_date
        FROM questions q
        JOIN chapters c ON c.id = q.chapter_id
    """
    parameters: list[str] = []
    if keyword:
        base_sql += " WHERE q.term LIKE ? OR q.definition LIKE ?"
        like_value = f"%{keyword}%"
        parameters.extend([like_value, like_value])
    base_sql += " ORDER BY c.sort_order, q.id"

    with get_connection() as connection:
        rows = connection.execute(base_sql, parameters).fetchall()

    return SearchResponse(questions=[WrongQuestionItem(**row) for row in rows])
