from typing import Literal

from pydantic import BaseModel, Field, field_validator

from .config import MAX_HISTORY_CHARS, MAX_HISTORY_TURNS, MAX_QUESTION_CHARS


class HistoryTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=MAX_HISTORY_CHARS)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=MAX_QUESTION_CHARS)
    history: list[HistoryTurn] = Field(default_factory=list, max_length=MAX_HISTORY_TURNS)

    @field_validator("question")
    @classmethod
    def _not_blank(cls, v: str) -> str:
        v = "".join(ch for ch in v if ch == "\n" or ch >= " ").strip()
        if not v:
            raise ValueError("Question must not be empty.")
        return v


class Source(BaseModel):
    page: int
    chunk_id: str
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source]
    model: str
    grounded: bool


class GeminiAnswer(BaseModel):
    """Structured output requested from Gemini."""

    answer: str
    grounded: bool
    used_chunk_ids: list[str]
