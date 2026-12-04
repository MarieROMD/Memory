"""API tests for Smart Sport Advisor (sports socks and Gravel bicycles)."""

from fastapi.testclient import TestClient


def test_list_products_and_detail(client: TestClient) -> None:
    list_res = client.get("/api/v1/sport-advisor/products?category=gravel_bicycle")
    assert list_res.status_code == 200
    items = list_res.json()["items"]
    assert len(items) >= 2
    product_id = items[0]["id"]

    detail_res = client.get(f"/api/v1/sport-advisor/products/{product_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["repairability_score"] > 7.0
    assert detail["maintenance_guide"]
    assert detail["second_life_options"]


def test_recommendations_for_socks_and_gravel_bike(client: TestClient) -> None:
    gravel_res = client.post(
        "/api/v1/sport-advisor/recommendations",
        json={
            "category": "gravel_bicycle",
            "usage": "bikepacking",
            "skill_level": "intermediate",
            "size": "M",
            "rider_height_cm": 176,
            "priority": "repairability",
        },
    )
    assert gravel_res.status_code == 200
    gravel_recs = gravel_res.json()["recommendations"]
    assert len(gravel_recs) >= 1
    top_bike = gravel_recs[0]
    assert top_bike["recommended_size"] == "M"
    assert "repairability index" in top_bike["repairability_summary"].lower()
    assert top_bike["maintenance_advice"]
    assert top_bike["second_life_advice"]

    socks_res = client.post(
        "/api/v1/sport-advisor/recommendations",
        json={
            "category": "sports_socks",
            "usage": "long_distance_trail",
            "skill_level": "beginner",
            "size": "39-42",
            "priority": "durability",
        },
    )
    assert socks_res.status_code == 200
    socks_recs = socks_res.json()["recommendations"]
    assert len(socks_recs) >= 1
    assert socks_recs[0]["recommended_size"] == "39-42"
