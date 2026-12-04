"""API integration tests for MEMORA / HUMANITY 2046 upgraded and signature endpoints."""

from fastapi.testclient import TestClient


def test_global_search_constellation_and_eco_lab(client: TestClient) -> None:
    search_resp = client.get("/api/v1/museum/search?q=gravel")
    assert search_resp.status_code == 200
    search_data = search_resp.json()
    assert len(search_data["innovations"]) >= 1
    assert len(search_data["sport_products"]) >= 1

    constellation_resp = client.get("/api/v1/museum/constellation")
    assert constellation_resp.status_code == 200
    constellation = constellation_resp.json()
    assert len(constellation["nodes"]) >= 10
    assert len(constellation["edges"]) >= 10
    assert any(n["kind"] == "concept" for n in constellation["nodes"])

    eco_resp = client.get("/api/v1/museum/eco-lab")
    assert eco_resp.status_code == 200
    eco = eco_resp.json()
    assert "methodology_disclaimer" in eco
    assert len(eco["products"]) >= 2
    assert eco["products"][0]["verified_metrics"]["data_quality"] == "verified_museum_record"
    assert eco["products"][0]["illustrative_lca_stages"][0]["data_quality"] == "illustrative_estimate"


def test_impact_ai_extended_modes_and_detective_stats(client: TestClient) -> None:
    ai_resp = client.post(
        "/api/v1/impact-ai/ask",
        json={
            "question": "Why are AI detectors unreliable?",
            "mode": "simplified",
            "conversation_history": [{"role": "user", "content": "Tell me about media literacy"}],
        },
    )
    assert ai_resp.status_code == 200
    ai_data = ai_resp.json()
    assert ai_data["simplified_summary"] is not None
    assert isinstance(ai_data["related_innovations"], list)
    assert isinstance(ai_data["recommended_exhibitions"], list)

    stats_resp = client.get("/api/v1/detective/stats")
    assert stats_resp.status_code == 200
    assert "total_sessions_completed" in stats_resp.json()


def test_future_twin_simulation_and_saved_scenarios(client: TestClient) -> None:
    presets_resp = client.get("/api/v1/future-twin/presets")
    assert presets_resp.status_code == 200
    presets = presets_resp.json()["presets"]
    assert len(presets) >= 3

    sim_resp = client.post(
        "/api/v1/future-twin/simulate",
        json={
            "renewable_energy_pct": 85,
            "water_circularity_pct": 75,
            "urban_green_pct": 72,
            "sustainable_mobility_pct": 80,
            "circular_economy_pct": 78,
        },
    )
    assert sim_resp.status_code == 200
    sim = sim_resp.json()["metrics"]
    assert sim["environmental_indicators"]["co2_reduction_pct"] > 50
    assert sim["epistemic_notice"]["classification"] == "illustrative_museum_simulation"

    save_resp = client.post(
        "/api/v1/future-twin/scenarios",
        json={
            "name": "Green Harbor 2046",
            "parameters": {
                "renewable_energy_pct": 85,
                "water_circularity_pct": 75,
                "urban_green_pct": 72,
                "sustainable_mobility_pct": 80,
                "circular_economy_pct": 78,
            },
        },
    )
    assert save_resp.status_code == 201
    list_resp = client.get("/api/v1/future-twin/scenarios")
    assert list_resp.status_code == 200
    assert any(s["name"] == "Green Harbor 2046" for s in list_resp.json())


def test_time_capsule_privacy_consent_and_resonance(client: TestClient) -> None:
    visitor_resp = client.post("/api/v1/passport/visitors", json={"alias": "CapsuleAuthor"})
    visitor_code = visitor_resp.json()["visitor_code"]

    # Public without consent must fail validation
    bad_resp = client.post(
        "/api/v1/time-capsules",
        json={
            "title": "Public without consent",
            "message": "This should fail without explicit consent.",
            "category": "ecological_hope",
            "is_public": True,
            "consent_public_share": False,
            "visitor_code": visitor_code,
        },
    )
    assert bad_resp.status_code == 422

    # Private capsule must stay hidden from /public
    priv_resp = client.post(
        "/api/v1/time-capsules",
        json={
            "title": "Private Letter 2046",
            "message": "Only visible to my anonymous passport code.",
            "category": "letter_to_future_self",
            "is_public": False,
            "consent_public_share": False,
            "visitor_code": visitor_code,
        },
    )
    assert priv_resp.status_code == 201
    priv_id = priv_resp.json()["id"]

    pub_list = client.get("/api/v1/time-capsules/public").json()["items"]
    assert all(item["id"] != priv_id for item in pub_list)

    mine_list = client.get(f"/api/v1/time-capsules/mine?visitor_code={visitor_code}").json()
    assert any(item["id"] == priv_id for item in mine_list)

    # Public capsule with consent succeeds and supports resonance
    pub_resp = client.post(
        "/api/v1/time-capsules",
        json={
            "title": "Shared 2046 Vision",
            "message": "Shared voluntarily with future visitors.",
            "category": "community_promise",
            "is_public": True,
            "consent_public_share": True,
            "visitor_code": visitor_code,
        },
    )
    assert pub_resp.status_code == 201
    pub_id = pub_resp.json()["id"]
    res_resp = client.post(f"/api/v1/time-capsules/{pub_id}/resonate")
    assert res_resp.status_code == 200
    assert res_resp.json()["resonances_count"] == 1


def test_future_quest_progression_and_puzzle(client: TestClient) -> None:
    visitor_resp = client.post("/api/v1/passport/visitors", json={"alias": "QuestExplorer"})
    visitor_code = visitor_resp.json()["visitor_code"]

    missions_resp = client.get(f"/api/v1/quests/missions?visitor_code={visitor_code}")
    assert missions_resp.status_code == 200
    missions = missions_resp.json()["missions"]
    assert len(missions) >= 4

    slug = "sustainable-city-2046"
    for step_id in ["step-sponge", "step-horizon", "step-twin"]:
        step_resp = client.post(
            f"/api/v1/quests/missions/{slug}/progress",
            json={"visitor_code": visitor_code, "complete_step_id": step_id},
        )
        assert step_resp.status_code == 200

    puzzle_resp = client.post(
        f"/api/v1/quests/missions/{slug}/progress",
        json={"visitor_code": visitor_code, "puzzle_option_id": "b"},
    )
    assert puzzle_resp.status_code == 200
    pdata = puzzle_resp.json()
    assert pdata["puzzle_correct"] is True
    assert pdata["completed"] is True
    assert pdata["xp_earned"] >= 120
