"""API tests for the Digital Museum module."""

from fastapi.testclient import TestClient


def test_categories_and_exhibitions(client: TestClient) -> None:
    cat_res = client.get("/api/v1/museum/categories")
    assert cat_res.status_code == 200
    categories = cat_res.json()
    assert len(categories) >= 5

    ex_res = client.get("/api/v1/museum/exhibitions?featured=true&page=1&page_size=2")
    assert ex_res.status_code == 200
    ex_body = ex_res.json()
    assert ex_body["total"] >= 2
    assert len(ex_body["items"]) <= 2
    assert all(item["is_featured"] is True for item in ex_body["items"])

    first_id = ex_body["items"][0]["id"]
    detail_res = client.get(f"/api/v1/museum/exhibitions/{first_id}")
    assert detail_res.status_code == 200
    assert detail_res.json()["exhibition"]["id"] == first_id
    assert len(detail_res.json()["innovations"]) >= 1


def test_innovations_search_filter_and_timeline(client: TestClient) -> None:
    search_res = client.get("/api/v1/museum/innovations?search=gravel&trl_min=7")
    assert search_res.status_code == 200
    items = search_res.json()["items"]
    assert len(items) >= 1
    assert any("gravel" in item["title"].lower() or "gravel" in item["summary"].lower() for item in items)

    invalid_years = client.get("/api/v1/museum/innovations?min_year=2040&max_year=2030")
    assert invalid_years.status_code == 422
    assert invalid_years.json()["error_code"] == "validation_error"

    timeline_res = client.get("/api/v1/museum/timeline")
    assert timeline_res.status_code == 200
    eras = timeline_res.json()
    assert len(eras) == 3
    assert sum(len(era["innovations"]) for era in eras) >= 10
