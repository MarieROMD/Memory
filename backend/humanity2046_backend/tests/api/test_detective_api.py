"""API tests for Human or AI? 5-8 question interactive sessions."""

from fastapi.testclient import TestClient


def test_detective_session_bounds_and_full_completion(client: TestClient) -> None:
    too_short = client.post("/api/v1/detective/sessions", json={"question_count": 4})
    assert too_short.status_code == 422

    too_long = client.post("/api/v1/detective/sessions", json={"question_count": 9})
    assert too_long.status_code == 422

    # Create anonymous visitor first so completion credits passport
    passport_res = client.post("/api/v1/passport/visitors", json={"alias": "VerifierBot"})
    visitor_code = passport_res.json()["visitor_code"]

    start_res = client.post(
        "/api/v1/detective/sessions",
        json={"question_count": 5, "visitor_code": visitor_code},
    )
    assert start_res.status_code == 201
    session_data = start_res.json()
    session_id = session_data["session_id"]
    questions = session_data["questions"]
    assert len(questions) == 5
    # Public questions must never leak answer keys
    assert "best_option_id" not in questions[0]

    for idx, q in enumerate(questions):
        chosen_opt = q["options"][1]["option_id"]
        ans_res = client.post(
            f"/api/v1/detective/sessions/{session_id}/answers",
            json={"question_id": q["id"], "selected_option_id": chosen_opt},
        )
        assert ans_res.status_code == 200
        ans_body = ans_res.json()
        assert ans_body["answered_count"] == idx + 1
        if idx < 4:
            assert ans_body["session_completed"] is False
            assert ans_body["evaluation"] is None
        else:
            assert ans_body["session_completed"] is True
            evaluation = ans_body["evaluation"]
            assert evaluation is not None
            assert evaluation["critical_thinking_profile"]
            assert "reliably identify" in evaluation["limitations_notice"].lower()

    # Duplicate answer after completion should return 409 Conflict
    dup_res = client.post(
        f"/api/v1/detective/sessions/{session_id}/answers",
        json={"question_id": questions[0]["id"], "selected_option_id": "a"},
    )
    assert dup_res.status_code == 409

    # Passport should reflect completed detective activity
    updated_passport = client.get(f"/api/v1/passport/visitors/{visitor_code}").json()
    assert updated_passport["total_points"] > 0
    assert "detective" in updated_passport["modules_completed"]
