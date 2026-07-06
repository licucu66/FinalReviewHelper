from pydantic import BaseModel, Field


class ChapterImportSummary(BaseModel):
    title: str
    count: int


class ImportResponse(BaseModel):
    success: bool
    chapters_count: int
    questions_count: int
    chapters: list[ChapterImportSummary]


class ChapterItem(BaseModel):
    id: int
    title: str
    question_count: int


class ChaptersResponse(BaseModel):
    chapters: list[ChapterItem]
    sections: list[str] = Field(default_factory=list)


class QuestionItem(BaseModel):
    id: int
    chapter_title: str
    section: str
    term: str
    definition: str


class QuestionsResponse(BaseModel):
    questions: list[QuestionItem]
    total: int
    has_more: bool


class AnswerSubmission(BaseModel):
    question_id: int
    user_answer: int


class SubmitRequest(BaseModel):
    answers: list[AnswerSubmission]
    mapping: list[int]


class AnswerResult(BaseModel):
    question_id: int
    term: str
    correct: bool
    correct_index: int | None = None
    user_answer: int | None = None
    correct_definition: str
    user_answer_definition: str | None = None


class SubmitResponse(BaseModel):
    results: list[AnswerResult]
    correct_count: int
    total: int
    accuracy: float


class ChapterStatsItem(BaseModel):
    title: str
    total: int
    wrong: int
    accuracy: float


class StatsResponse(BaseModel):
    total_questions: int
    mastered_count: int
    wrong_questions_count: int
    chapter_stats: list[ChapterStatsItem]


class WrongQuestionItem(BaseModel):
    id: int
    chapter_title: str
    section: str
    term: str
    definition: str
    wrong_count: int
    last_wrong_date: str


class SearchResponse(BaseModel):
    questions: list[WrongQuestionItem]
