"""API tests for Break the Barriers scores, leaderboard, and achievements."""

from fastapi.testclient import TestClient


def test_submit_score_leaderboard_and_unlock_achievements(client: TestClient) -> None:
    passport_res = client.post("/api/v1/passport/visitors", json={"alias": "BarrierHero"})
    visitor_code = passport_res.json()["visitor_code"]

    submit_res = client.post(
        "/api/v1/barriers/scores",
        json={
            "player_alias": "BarrierHero",
            "game_mode": "accessibility_sprint",
            "score": 1650,
            "barriers_broken": 20,
            "duration_seconds": 88,
            "accuracy_rate": 96.0,
            "visitor_code": visitor_code,
        },
    )
    assert submit_res.status_code == 201
    sub_body = submit_res.json()
    assert sub_body["passport_points_awarded"] > 0
    unlocked_codes = {a["achievement_code"] for a in sub_body["newly_unlocked_achievements"]}
    assert {"first_step_2046", "barrier_breaker_rookie", "inclusion_champion_1000"} <= unlocked_codes

    lb_res = client.get("/api/v1/barriers/leaderboard?game_mode=accessibility_sprint&page=1&page_size=5")
    assert lb_res.status_code == 200
    lb_items = lb_res.json()["items"]
    assert lb_items[0]["player_alias"] == "BarrierHero"
    assert lb_items[0]["score"] == 1650

    ach_res = client.get("/api/v1/barriers/achievements")
    assert ach_res.status_code == 200
    assert len(ach_res.json()) >= 6
