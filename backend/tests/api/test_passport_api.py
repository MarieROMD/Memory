"""API tests for Future Passport anonymous progress and real-world commitments."""

from fastapi.testclient import TestClient


def test_future_passport_lifecycle_activities_and_commitments(client: TestClient) -> None:
    tpl_res = client.get("/api/v1/passport/commitments/templates")
    assert tpl_res.status_code == 200
    assert len(tpl_res.json()) >= 4

    create_res = client.post("/api/v1/passport/visitors", json={"alias": "SolarRider"})
    assert create_res.status_code == 201
    passport = create_res.json()
    code = passport["visitor_code"]
    assert code.startswith("H46-")
    assert passport["total_points"] == 0

    act_res = client.post(
        f"/api/v1/passport/visitors/{code}/activities",
        json={
            "activity_type": "exhibition_visit",
            "module": "museum",
            "reference_id": "sobriety-by-design-2030",
            "title": "Visited Sobriety by Design",
            "points_earned": 30,
        },
    )
    assert act_res.status_code == 201
    act_body = act_res.json()
    assert act_body["passport"]["total_points"] >= 30
    assert "first_step_2046" in {
        a["achievement_code"] for a in act_body["newly_unlocked_achievements"]
    }

    commit_res = client.post(
        f"/api/v1/passport/visitors/{code}/commitments",
        json={
            "category": "circular_economy",
            "title": "Repair Before Replace",
            "description": "Darn worn socks and service my gravel bike drivetrain instead of replacing.",
            "target_horizon": "6 months",
            "impact_points": 45,
        },
    )
    assert commit_res.status_code == 201
    commitment_id = commit_res.json()["commitment"]["id"]

    patch_res = client.patch(
        f"/api/v1/passport/visitors/{code}/commitments/{commitment_id}",
        json={"status": "completed"},
    )
    assert patch_res.status_code == 200
    patch_body = patch_res.json()
    assert patch_body["commitment"]["status"] == "completed"
    unlocked = {a["achievement_code"] for a in patch_body["newly_unlocked_achievements"]}
    assert "promise_kept" in unlocked
    assert patch_body["passport"]["total_points"] >= 100
