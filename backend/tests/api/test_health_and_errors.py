"""API tests for health, OpenAPI docs, CORS, and centralized error handling."""

from fastapi.testclient import TestClient


def test_health_and_root(client: TestClient) -> None:
    root_res = client.get("/")
    assert root_res.status_code == 200
    assert root_res.json()["api_v1"] == "/api/v1"

    health_res = client.get("/api/v1/health")
    assert health_res.status_code == 200
    body = health_res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"


def test_openapi_and_cors_headers(client: TestClient) -> None:
    schema_res = client.get("/openapi.json")
    assert schema_res.status_code == 200
    paths = schema_res.json()["paths"]
    assert "/api/v1/museum/innovations" in paths
    assert "/api/v1/impact-ai/ask" in paths
    assert "/api/v1/detective/sessions" in paths
    assert "/api/v1/barriers/leaderboard" in paths
    assert "/api/v1/sport-advisor/recommendations" in paths
    assert "/api/v1/passport/visitors" in paths

    cors_res = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert cors_res.status_code == 200
    assert cors_res.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_centralized_404_and_422_error_envelope(client: TestClient) -> None:
    not_found = client.get("/api/v1/museum/innovations/999999")
    assert not_found.status_code == 404
    nf_body = not_found.json()
    assert nf_body["error_code"] == "not_found"
    assert nf_body["path"] == "/api/v1/museum/innovations/999999"

    bad_page = client.get("/api/v1/museum/innovations?page=0")
    assert bad_page.status_code == 422
    assert bad_page.json()["error_code"] == "request_validation_error"
