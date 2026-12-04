"""API tests for IMPACT AI module."""

from fastapi.testclient import TestClient


def test_impact_ai_status_never_exposes_key(client: TestClient) -> None:
    res = client.get("/api/v1/impact-ai/status")
    assert res.status_code == 200
    body = res.json()
    assert body["provider_mode"] == "local_fallback"
    assert body["external_api_key_configured"] is False
    assert body["knowledge_base_count"] >= 5
    assert "api_key" not in body


def test_impact_ai_ask_grounded_and_unknown_topics(client: TestClient) -> None:
    kb_res = client.get("/api/v1/impact-ai/knowledge-base?page=1&page_size=5")
    assert kb_res.status_code == 200
    assert kb_res.json()["total"] >= 5

    ask_res = client.post(
        "/api/v1/impact-ai/ask",
        json={"question": "Why are AI detectors unreliable and how should we verify claims?"},
    )
    assert ask_res.status_code == 200
    data = ask_res.json()
    assert data["provider_mode"] == "local_fallback"
    assert data["uncertainty_level"] in {"low", "medium"}
    assert len(data["sources"]) >= 1
    assert len(data["actionable_recommendations"]) >= 1
    assert data["limitations"]

    unknown_res = client.post(
        "/api/v1/impact-ai/ask",
        json={"question": "Explain medieval Lithuanian pottery glazing techniques"},
    )
    assert unknown_res.status_code == 200
    assert unknown_res.json()["uncertainty_level"] == "high"
