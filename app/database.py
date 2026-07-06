import sqlite3
from pathlib import Path
from typing import Any


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "quiz.db"


def _dict_factory(cursor: sqlite3.Cursor, row: tuple[Any, ...]) -> dict[str, Any]:
    return {column[0]: row[index] for index, column in enumerate(cursor.description)}


def get_connection() -> sqlite3.Connection:
    init_db()
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = _dict_factory
    return connection


def init_db() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as connection:
        cursor = connection.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS chapters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                sort_order INTEGER DEFAULT 0
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS questions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                chapter_id INTEGER NOT NULL REFERENCES chapters(id),
                section TEXT DEFAULT '',
                term TEXT NOT NULL,
                definition TEXT NOT NULL,
                wrong_count INTEGER DEFAULT 0,
                last_wrong_date TEXT DEFAULT ''
            )
            """
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_questions_chapter_id ON questions(chapter_id)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_questions_wrong_count ON questions(wrong_count)"
        )
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_questions_term ON questions(term)")
        connection.commit()


def clear_all_data(connection: sqlite3.Connection) -> None:
    cursor = connection.cursor()
    cursor.execute("DELETE FROM questions")
    cursor.execute("DELETE FROM chapters")
    cursor.execute("DELETE FROM sqlite_sequence WHERE name IN ('questions', 'chapters')")
    connection.commit()


def insert_chapter(connection: sqlite3.Connection, title: str, sort_order: int) -> int:
    cursor = connection.cursor()
    cursor.execute(
        "INSERT INTO chapters (title, sort_order) VALUES (?, ?)",
        (title.strip(), sort_order),
    )
    return int(cursor.lastrowid)


def insert_question(
    connection: sqlite3.Connection,
    chapter_id: int,
    section: str,
    term: str,
    definition: str,
) -> int:
    cursor = connection.cursor()
    cursor.execute(
        """
        INSERT INTO questions (chapter_id, section, term, definition)
        VALUES (?, ?, ?, ?)
        """,
        (chapter_id, section.strip(), term.strip(), definition.strip()),
    )
    return int(cursor.lastrowid)
