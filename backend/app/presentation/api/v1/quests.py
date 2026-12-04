"""Future Quest interactive museum missions, scientific puzzles, and XP progression."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.application.dto.passport import RecordActivityDTO
from app.application.use_cases.passport import PassportUseCases
from app.core.exceptions import NotFoundError, ValidationError
from app.infrastructure.database.models import QuestProgressModel, VisitorModel
from app.infrastructure.database.session import get_db_session
from app.presentation.dependencies import get_passport_use_cases

router = APIRouter(prefix="/quests", tags=["Future Quest"])

QUEST_MISSIONS = [
    {
        "slug": "sustainable-city-2046",
        "title": "Build the Sustainable City of 2046",
        "theme": "Ecological Transition",
        "difficulty": "Core Mission",
        "xp_reward": 120,
        "badge_title": "2046 Urban Architect",
        "summary": "Explore thermal microgrids, sponge corridors, and the Future Twin to design a heat-resilient district.",
        "steps": [
            {
                "id": "step-sponge",
                "title": "Inspect Sponge-City Thermal Corridors",
                "module_route": "/museum?category=ecological-transition",
                "hint": "Examine how permeable mineral-biochar cycling paths reduce peak urban heat.",
            },
            {
                "id": "step-horizon",
                "title": "Visit Horizon 2046 City Districts",
                "module_route": "/horizon-2046",
                "hint": "Explore renewable energy and urban biodiversity districts inside the Dome.",
            },
            {
                "id": "step-twin",
                "title": "Run a Future Twin Simulation",
                "module_route": "/future-twin",
                "hint": "Test how urban green spaces and water circularity lower the water stress index.",
            },
        ],
        "puzzle": {
            "prompt": "Which architectural pairing reduces peak summer street heat while preventing flash-flood runoff?",
            "options": [
                {"id": "a", "label": "Impermeable black asphalt + oversized storm drains"},
                {"id": "b", "label": "Permeable mineral-biochar corridors + tree canopy + urban wetlands"},
                {"id": "c", "label": "Windowless glass towers + outdoor diesel chillers"},
            ],
            "correct_option_id": "b",
            "explanation": "Sponge-city permeable pavements and canopy shade absorb stormwater and cut peak street temperatures by up to 4.5°C.",
        },
    },
    {
        "slug": "guardian-of-provenance",
        "title": "Guardian of Truth & Provenance",
        "theme": "Media Literacy & Responsible AI",
        "difficulty": "Critical Lab",
        "xp_reward": 110,
        "badge_title": "Provenance Sentinel",
        "summary": "Master primary-source verification, C2PA credentials, and uncertainty-aware AI mediation.",
        "steps": [
            {
                "id": "step-impact",
                "title": "Consult IMPACT AI with Citations",
                "module_route": "/impact-ai",
                "hint": "Ask IMPACT AI why automated AI detectors cannot be trusted alone.",
            },
            {
                "id": "step-detective",
                "title": "Complete a Human or AI? Dossier",
                "module_route": "/detective",
                "hint": "Practice lateral reading and DOI verification in the Evidence Lab.",
            },
            {
                "id": "step-constellation",
                "title": "Trace Provenance in Knowledge Constellation",
                "module_route": "/constellation",
                "hint": "Inspect how Responsible AI connects to Civic Media Provenance.",
            },
        ],
        "puzzle": {
            "prompt": "A free web tool flags an article as '92% AI-generated'. What is the soundest next step?",
            "options": [
                {"id": "a", "label": "Treat 92% as definitive proof and ban the author"},
                {"id": "b", "label": "Check primary sources, author accountability, and provenance records"},
                {"id": "c", "label": "Run it through a second free detector and average the percentages"},
            ],
            "correct_option_id": "b",
            "explanation": "AI detectors suffer from false positives and easy evasion; primary-source and provenance verification remain essential.",
        },
    },
    {
        "slug": "universal-access-architect",
        "title": "Universal Access Architect",
        "theme": "Accessibility & Inclusion",
        "difficulty": "Inclusive Design",
        "xp_reward": 100,
        "badge_title": "Barrier Breaker Architect",
        "summary": "Experience keyboard navigation, contrast standards, and step-free urban wayfinding.",
        "steps": [
            {
                "id": "step-barriers-lab",
                "title": "Complete a Break the Barriers Lab Challenge",
                "module_route": "/barriers",
                "hint": "Try the Contrast Experiment or Keyboard Navigation Maze.",
            },
            {
                "id": "step-tactile",
                "title": "Inspect Tactile Wayfinding Grid",
                "module_route": "/museum?category=inclusive-society",
                "hint": "Learn how passive solar beacons guide blind and neurodivergent visitors privately.",
            },
            {
                "id": "step-a11y-bar",
                "title": "Test the Universal Comfort Toolbar",
                "module_route": "/hall",
                "hint": "Toggle high contrast or dyslexia spacing from the museum header.",
            },
        ],
        "puzzle": {
            "prompt": "What minimum contrast ratio does WCAG 2.2 AA require for normal body text?",
            "options": [
                {"id": "a", "label": "1.8 : 1"},
                {"id": "b", "label": "4.5 : 1"},
                {"id": "c", "label": "2.2 : 1"},
            ],
            "correct_option_id": "b",
            "explanation": "WCAG 2.2 AA requires at least 4.5:1 contrast for normal text (and 3:1 for large text) to maintain legibility.",
        },
    },
    {
        "slug": "circular-engineering-pioneer",
        "title": "Circular Mobility & Eco-Design Pioneer",
        "theme": "Circular Economy",
        "difficulty": "Engineering Lab",
        "xp_reward": 115,
        "badge_title": "Circular Engineer",
        "summary": "Compare product lifecycles, repairability indices, and second-life pathways.",
        "steps": [
            {
                "id": "step-sport",
                "title": "Configure Equipment in Smart Sport Advisor",
                "module_route": "/sport-advisor",
                "hint": "Compare the Rhône Chromoly Gravel Bike and TerraLoop Merino Socks.",
            },
            {
                "id": "step-ecolab",
                "title": "Analyze Lifecycle Trade-Offs in Eco Impact Lab",
                "module_route": "/eco-lab",
                "hint": "Inspect raw material vs. repairability trade-offs.",
            },
            {
                "id": "step-repair-passport",
                "title": "Review Open Digital Repair Passport",
                "module_route": "/museum?category=circular-mobility",
                "hint": "See how open NFC repair manuals extend product lifespans.",
            },
        ],
        "puzzle": {
            "prompt": "Why does a threaded BSA bottom bracket with external cable routing boost repairability?",
            "options": [
                {"id": "a", "label": "It locks repairs exclusively to brand-certified flagship stores"},
                {"id": "b", "label": "It uses universal non-proprietary parts serviceable in any local workshop"},
                {"id": "c", "label": "It permanently bonds the bearings inside carbon fiber"},
            ],
            "correct_option_id": "b",
            "explanation": "Standardized threaded interfaces and external routing allow any community bike mechanic to service and extend frame life.",
        },
    },
]

MISSION_BY_SLUG = {m["slug"]: m for m in QUEST_MISSIONS}


class UpdateQuestProgressRequest(BaseModel):
    visitor_code: str = Field(..., min_length=4, max_length=40)
    complete_step_id: str | None = Field(default=None, max_length=80)
    puzzle_option_id: str | None = Field(default=None, max_length=20)


@router.get("/missions", summary="List Future Quest missions and optional visitor progress")
def list_quest_missions(
    visitor_code: str | None = Query(default=None, max_length=40),
    db: Session = Depends(get_db_session),
) -> dict:
    progress_by_slug: dict[str, QuestProgressModel] = {}
    if visitor_code:
        rows = db.scalars(
            select(QuestProgressModel).where(QuestProgressModel.visitor_code == visitor_code)
        ).all()
        progress_by_slug = {r.mission_slug: r for r in rows}

    missions_out = []
    total_xp = 0
    for mission in QUEST_MISSIONS:
        prog = progress_by_slug.get(mission["slug"])
        completed_steps = list(prog.completed_step_ids) if prog else []
        puzzle_solved = bool(prog.puzzle_solved) if prog else False
        xp_earned = prog.xp_earned if prog else 0
        total_xp += xp_earned
        missions_out.append(
            {
                "slug": mission["slug"],
                "title": mission["title"],
                "theme": mission["theme"],
                "difficulty": mission["difficulty"],
                "xp_reward": mission["xp_reward"],
                "badge_title": mission["badge_title"],
                "summary": mission["summary"],
                "steps": mission["steps"],
                "puzzle": {
                    "prompt": mission["puzzle"]["prompt"],
                    "options": mission["puzzle"]["options"],
                },
                "progress": {
                    "completed_step_ids": completed_steps,
                    "puzzle_solved": puzzle_solved,
                    "xp_earned": xp_earned,
                    "completed": prog is not None and prog.completed_at is not None,
                    "completed_at": prog.completed_at.isoformat() if prog and prog.completed_at else None,
                },
            }
        )

    return {"missions": missions_out, "total_quest_xp": total_xp}


@router.post("/missions/{mission_slug}/progress", summary="Record quest step or solve mission puzzle")
def update_quest_progress(
    mission_slug: str,
    payload: UpdateQuestProgressRequest,
    db: Session = Depends(get_db_session),
    passport_uc: PassportUseCases = Depends(get_passport_use_cases),
) -> dict:
    mission = MISSION_BY_SLUG.get(mission_slug)
    if mission is None:
        raise NotFoundError(f"Quest mission '{mission_slug}' was not found.")

    visitor = db.scalar(select(VisitorModel).where(VisitorModel.visitor_code == payload.visitor_code))
    if visitor is None:
        raise NotFoundError(f"Visitor '{payload.visitor_code}' was not found.")

    prog = db.scalar(
        select(QuestProgressModel).where(
            QuestProgressModel.visitor_code == payload.visitor_code,
            QuestProgressModel.mission_slug == mission_slug,
        )
    )
    if prog is None:
        prog = QuestProgressModel(
            visitor_code=payload.visitor_code,
            mission_slug=mission_slug,
            completed_step_ids=[],
            puzzle_solved=False,
            xp_earned=0,
        )
        db.add(prog)
        db.flush()

    steps = list(prog.completed_step_ids or [])
    valid_step_ids = {s["id"] for s in mission["steps"]}
    xp_delta = 0

    if payload.complete_step_id:
        if payload.complete_step_id not in valid_step_ids:
            raise ValidationError(f"Step '{payload.complete_step_id}' does not belong to mission '{mission_slug}'.")
        if payload.complete_step_id not in steps:
            steps.append(payload.complete_step_id)
            prog.completed_step_ids = steps
            xp_delta += 20

    puzzle_feedback = None
    puzzle_correct = None
    if payload.puzzle_option_id:
        correct_id = mission["puzzle"]["correct_option_id"]
        puzzle_correct = payload.puzzle_option_id == correct_id
        puzzle_feedback = (
            mission["puzzle"]["explanation"]
            if puzzle_correct
            else "Not quite — review the exhibition hints and try again."
        )
        if puzzle_correct and not prog.puzzle_solved:
            prog.puzzle_solved = True
            xp_delta += 40

    all_steps_done = len(steps) >= len(mission["steps"])
    newly_completed = False
    if all_steps_done and prog.puzzle_solved and prog.completed_at is None:
        prog.completed_at = datetime.now(UTC)
        newly_completed = True
        bonus = max(0, mission["xp_reward"] - (prog.xp_earned + xp_delta))
        xp_delta += bonus

    prog.xp_earned += xp_delta
    db.commit()
    db.refresh(prog)

    if xp_delta > 0:
        passport_uc.record_activity(
            RecordActivityDTO(
                visitor_code=payload.visitor_code,
                activity_type="quest_progress",
                module="museum",
                reference_id=f"quest-{mission_slug}-{'complete' if newly_completed else 'step'}",
                title=(
                    f"Completed Quest: {mission['title']}"
                    if newly_completed
                    else f"Quest Progress: {mission['title']}"
                ),
                points_earned=xp_delta,
                metadata={"mission_slug": mission_slug, "xp_earned": prog.xp_earned},
            ),
            allow_duplicate=True,
        )

    return {
        "mission_slug": mission_slug,
        "completed_step_ids": list(prog.completed_step_ids or []),
        "puzzle_solved": prog.puzzle_solved,
        "puzzle_correct": puzzle_correct,
        "puzzle_feedback": puzzle_feedback,
        "xp_earned": prog.xp_earned,
        "xp_delta": xp_delta,
        "completed": prog.completed_at is not None,
    }
