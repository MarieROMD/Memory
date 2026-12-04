"""SQLAlchemy repository for IMPACT AI knowledge base retrieval."""

import re

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.entities.impact_ai import KnowledgeArticle
from app.domain.repositories.knowledge_repository import KnowledgeRepository
from app.infrastructure.database.models import KnowledgeArticleModel

_STOPWORDS = {
    "the",
    "and",
    "for",
    "with",
    "that",
    "this",
    "what",
    "how",
    "why",
    "when",
    "where",
    "are",
    "can",
    "does",
    "about",
    "from",
    "into",
    "your",
    "our",
    "les",
    "des",
    "une",
    "pour",
    "dans",
    "avec",
}


class SQLAlchemyKnowledgeRepository(KnowledgeRepository):
    """Retrieves and scores curated museum knowledge articles."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_articles(
        self,
        *,
        topic: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[KnowledgeArticle], int]:
        stmt = select(KnowledgeArticleModel)
        count_stmt = select(func.count(KnowledgeArticleModel.id))

        if topic and topic.strip():
            t = topic.strip().lower()
            stmt = stmt.where(func.lower(KnowledgeArticleModel.topic) == t)
            count_stmt = count_stmt.where(func.lower(KnowledgeArticleModel.topic) == t)

        total = int(self._session.scalar(count_stmt) or 0)
        rows = self._session.scalars(
            stmt.order_by(KnowledgeArticleModel.id).offset(offset).limit(limit)
        ).all()
        return [self._to_entity(row) for row in rows], total

    def search_relevant_articles(
        self,
        query: str,
        *,
        topic: str | None = None,
        limit: int = 4,
    ) -> list[tuple[KnowledgeArticle, float]]:
        stmt = select(KnowledgeArticleModel)
        if topic and topic.strip():
            stmt = stmt.where(func.lower(KnowledgeArticleModel.topic) == topic.strip().lower())
        rows = self._session.scalars(stmt).all()

        tokens = self._tokenize(query)
        if not tokens:
            return []

        scored: list[tuple[KnowledgeArticle, float]] = []
        for row in rows:
            article = self._to_entity(row)
            score = self._score_article(tokens, query.lower(), article)
            if score >= 0.18:
                scored.append((article, round(min(score, 1.0), 3)))

        scored.sort(key=lambda item: item[1], reverse=True)
        return scored[:limit]

    @staticmethod
    def _tokenize(text: str) -> set[str]:
        words = re.findall(r"[a-zA-Z0-9]{2,}", text.lower())
        return {w for w in words if w not in _STOPWORDS}

    @classmethod
    def _score_article(cls, query_tokens: set[str], raw_query: str, article: KnowledgeArticle) -> float:
        title_tokens = cls._tokenize(article.title)
        topic_tokens = cls._tokenize(article.topic.replace("_", " "))
        keyword_tokens = {k.lower() for k in article.keywords}
        content_tokens = cls._tokenize(article.content)

        title_hits = len(query_tokens & title_tokens)
        keyword_hits = sum(
            1
            for tok in query_tokens
            if tok in keyword_tokens
            or (len(tok) >= 4 and any(len(kw) >= 4 and (tok in kw or kw in tok) for kw in keyword_tokens))
        )
        topic_hits = len(query_tokens & topic_tokens)
        content_hits = len(query_tokens & content_tokens)

        weighted = (
            title_hits * 0.28
            + keyword_hits * 0.25
            + topic_hits * 0.18
            + content_hits * 0.09
        )
        if article.topic.replace("_", " ").lower() in raw_query:
            weighted += 0.15

        normalizer = max(1.0, len(query_tokens) * 0.45)
        return weighted / normalizer

    @staticmethod
    def _to_entity(row: KnowledgeArticleModel) -> KnowledgeArticle:
        return KnowledgeArticle(
            id=row.id,
            slug=row.slug,
            title=row.title,
            topic=row.topic,
            content=row.content,
            source_name=row.source_name,
            source_reference=row.source_reference,
            source_url=row.source_url,
            confidence_note=row.confidence_note,
            keywords=list(row.keywords or []),
            recommendations=list(row.recommendations or []),
        )
