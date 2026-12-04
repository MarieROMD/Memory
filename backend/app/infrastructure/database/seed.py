"""Idempotent database seed data for HUMANITY 2046 Digital Museum."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.infrastructure.database.models import (
    AchievementDefinitionModel,
    CategoryModel,
    DetectiveQuestionModel,
    ExhibitionModel,
    GameScoreModel,
    InnovationModel,
    KnowledgeArticleModel,
    SportProductModel,
    TimeCapsuleModel,
)


def seed_database(session: Session) -> None:
    """Populate initial museum catalog, KB, questions, products, capsules, and achievements idempotently."""
    categories_by_slug = _seed_categories(session)
    exhibitions_by_slug = _seed_exhibitions(session)
    _seed_innovations(session, categories_by_slug, exhibitions_by_slug)
    _seed_knowledge_articles(session)
    _seed_detective_questions(session)
    _seed_achievements(session)
    _seed_sport_products(session)
    _seed_sample_scores(session)
    _seed_time_capsules(session)
    session.commit()


def _seed_categories(session: Session) -> dict[str, CategoryModel]:
    existing = {row.slug: row for row in session.scalars(select(CategoryModel)).all()}
    entries = [
        {
            "slug": "ecological-transition",
            "name": "Ecological Transition",
            "description": "Low-carbon energy, urban cooling, and regenerative resource loops.",
            "accent_color": "#00A896",
        },
        {
            "slug": "responsible-ai",
            "name": "Responsible AI & Ethics",
            "description": "Transparent, frugal, auditable intelligence systems serving human agency.",
            "accent_color": "#3A86FF",
        },
        {
            "slug": "circular-mobility",
            "name": "Circular Mobility",
            "description": "Repairable human-powered transport, modular bicycles, and shared corridors.",
            "accent_color": "#FF9F1C",
        },
        {
            "slug": "inclusive-society",
            "name": "Inclusive Society",
            "description": "Universal accessibility, barrier-free civic spaces, and assistive open hardware.",
            "accent_color": "#E71D36",
        },
        {
            "slug": "resilient-health",
            "name": "Resilient Health & Biotech",
            "description": "Preventive community health, open diagnostics, and biosourced materials.",
            "accent_color": "#8338EC",
        },
    ]
    for item in entries:
        if item["slug"] not in existing:
            obj = CategoryModel(**item)
            session.add(obj)
            session.flush()
            existing[item["slug"]] = obj
    return existing


def _seed_exhibitions(session: Session) -> dict[str, ExhibitionModel]:
    existing = {row.slug: row for row in session.scalars(select(ExhibitionModel)).all()}
    entries = [
        {
            "slug": "sobriety-by-design-2030",
            "title": "Sobriety by Design",
            "subtitle": "From disposable convenience to repairable essentials (2026–2032)",
            "description": "Explores how modular hardware, open repair manuals, and low-tech resilience reshaped everyday consumer goods.",
            "curator_note": "True innovation in 2026–2032 was measured not by novelty, but by how easily a community could maintain it.",
            "location_wing": "North Pavilion — Gallery A",
            "year_start": 2026,
            "year_end": 2032,
            "sustainability_focus": "Right to repair & material longevity",
            "is_featured": True,
        },
        {
            "slug": "trust-in-the-synthetic-age",
            "title": "Trust in the Synthetic Age",
            "subtitle": "Verification, provenance, and human critical agency (2026–2038)",
            "description": "Examines cryptographic content provenance, citizen media literacy, and frugal AI governance.",
            "curator_note": "No algorithm replaced human judgment; instead, societies invested in verifiable sources and epistemic humility.",
            "location_wing": "East Atrium — Gallery B",
            "year_start": 2026,
            "year_end": 2038,
            "sustainability_focus": "Frugal compute & democratic transparency",
            "is_featured": True,
        },
        {
            "slug": "barrier-free-cities-2040",
            "title": "Barrier-Free Cities",
            "subtitle": "Designing urban life for every body and cognitive profile (2028–2042)",
            "description": "Showcases tactile navigation corridors, open-source prosthetics, and adaptive public transit.",
            "curator_note": "Accessibility stopped being an afterthought and became the foundational metric of civic engineering.",
            "location_wing": "South Rotunda — Gallery C",
            "year_start": 2028,
            "year_end": 2042,
            "sustainability_focus": "Universal design & social equity",
            "is_featured": False,
        },
        {
            "slug": "living-horizon-2046",
            "title": "Living Horizon 2046",
            "subtitle": "Regenerative bioregions and active mobility networks (2035–2046)",
            "description": "Projects how European and global cities reconnected urban food belts, gravel greenways, and circular microgrids.",
            "curator_note": "Twenty years after 2026, resilience belongs to connected local ecosystems.",
            "location_wing": "Central Dome — Gallery D",
            "year_start": 2035,
            "year_end": 2046,
            "sustainability_focus": "Net-positive ecosystems & active mobility",
            "is_featured": True,
        },
    ]
    for item in entries:
        if item["slug"] not in existing:
            obj = ExhibitionModel(**item)
            session.add(obj)
            session.flush()
            existing[item["slug"]] = obj
    return existing


def _seed_innovations(
    session: Session,
    categories: dict[str, CategoryModel],
    exhibitions: dict[str, ExhibitionModel],
) -> None:
    existing = {row.slug for row in session.scalars(select(InnovationModel)).all()}
    entries = [
        {
            "slug": "open-repair-passport-nfc",
            "title": "Open Digital Repair Passport",
            "summary": "Standardized QR/NFC lifecycle tag embedded in bikes, textiles, and electronics with disassembly guides.",
            "impact_description": "Increased average consumer product lifespan by 42% across European repair cooperatives.",
            "ethical_considerations": "Requires open non-proprietary schemas so small repair shops are never locked out.",
            "year_introduced": 2026,
            "year_horizon": 2028,
            "trl_level": 8,
            "origin_region": "France & Benelux",
            "artifact_code": "H46-ART-001",
            "tags": ["right-to-repair", "circular", "open-standard"],
            "exhibition_id": exhibitions["sobriety-by-design-2030"].id,
            "category_id": categories["ecological-transition"].id,
        },
        {
            "slug": "c2pa-civic-provenance-ledger",
            "title": "Civic Media Provenance Ledger",
            "summary": "Cryptographic signing workflow for public-interest journalism, scientific datasets, and municipal announcements.",
            "impact_description": "Empowered readers to verify origin and edit history without relying on opaque AI-detector scores.",
            "ethical_considerations": "Must protect whistleblower anonymity through selective disclosure signing.",
            "year_introduced": 2026,
            "year_horizon": 2029,
            "trl_level": 7,
            "origin_region": "European Union",
            "artifact_code": "H46-ART-002",
            "tags": ["provenance", "media-literacy", "cryptography"],
            "exhibition_id": exhibitions["trust-in-the-synthetic-age"].id,
            "category_id": categories["responsible-ai"].id,
        },
        {
            "slug": "modular-steel-gravel-commons",
            "title": "Modular All-Road Gravel Commons",
            "summary": "Standardized chromoly gravel frame using non-proprietary bearings, mechanical routing, and lifetime frame refurbishing.",
            "impact_description": "Cut per-kilometer commute emissions by 86% compared with solo electric SUV trips.",
            "ethical_considerations": "Ensures spare derailleur hangers and brake pads remain affordable and widely stocked.",
            "year_introduced": 2026,
            "year_horizon": 2030,
            "trl_level": 9,
            "origin_region": "Lyon & Alpine Corridor",
            "artifact_code": "H46-ART-003",
            "tags": ["gravel", "mobility", "repairability"],
            "exhibition_id": exhibitions["sobriety-by-design-2030"].id,
            "category_id": categories["circular-mobility"].id,
        },
        {
            "slug": "frugal-edge-audit-copilot",
            "title": "Frugal Knowledge-Grounded Copilot",
            "summary": "Low-energy local retrieval assistant that cites primary sources and surfaces explicit uncertainty bands.",
            "impact_description": "Reduced inference energy by 90% vs. frontier general models for public museum & library queries.",
            "ethical_considerations": "Explicitly refuses unsupported extrapolation and highlights epistemic gaps.",
            "year_introduced": 2026,
            "year_horizon": 2031,
            "trl_level": 8,
            "origin_region": "Toulouse & Nordic Labs",
            "artifact_code": "H46-ART-004",
            "tags": ["frugal-ai", "citations", "uncertainty"],
            "exhibition_id": exhibitions["trust-in-the-synthetic-age"].id,
            "category_id": categories["responsible-ai"].id,
        },
        {
            "slug": "tactile-acoustic-street-grid",
            "title": "Tactile & Acoustic Wayfinding Grid",
            "summary": "Passive solar urban beacons pairing standardized paving textures with multilingual bone-conduction audio cues.",
            "impact_description": "Removed physical and digital navigation barriers for blind, low-vision, and neurodivergent citizens.",
            "ethical_considerations": "Operates fully anonymously without tracking visitor smartphones or biometric profiles.",
            "year_introduced": 2027,
            "year_horizon": 2034,
            "trl_level": 7,
            "origin_region": "Nantes & Kyoto",
            "artifact_code": "H46-ART-005",
            "tags": ["accessibility", "universal-design", "privacy"],
            "exhibition_id": exhibitions["barrier-free-cities-2040"].id,
            "category_id": categories["inclusive-society"].id,
        },
        {
            "slug": "biosourced-mycelium-sport-textiles",
            "title": "Mono-Material Circular Sport Fibers",
            "summary": "Recycled merino-cellulosic athletic knit engineered without virgin elastane blending for clean fiber-to-fiber recycling.",
            "impact_description": "Eliminates microplastic shedding during wash cycles and enables closed-loop yarn recovery.",
            "ethical_considerations": "Balances compression durability with zero-PFAS water resistance.",
            "year_introduced": 2027,
            "year_horizon": 2035,
            "trl_level": 6,
            "origin_region": "Catalonia & Vosges",
            "artifact_code": "H46-ART-006",
            "tags": ["textiles", "microplastics", "circular-sport"],
            "exhibition_id": exhibitions["sobriety-by-design-2030"].id,
            "category_id": categories["ecological-transition"].id,
        },
        {
            "slug": "open-source-bionic-socket",
            "title": "Open-Source Adaptive Sport Prosthetics",
            "summary": "3D-knitted breathable liner and modular carbon-flax blade blueprint co-designed with para-athletes.",
            "impact_description": "Lowered cost of adaptive running and cycling prosthetics by 70% in community fablabs.",
            "ethical_considerations": "Open safety certification protocols are mandatory prior to clinical fitting.",
            "year_introduced": 2029,
            "year_horizon": 2037,
            "trl_level": 6,
            "origin_region": "Global FabLab Network",
            "artifact_code": "H46-ART-007",
            "tags": ["para-sport", "open-hardware", "health"],
            "exhibition_id": exhibitions["barrier-free-cities-2040"].id,
            "category_id": categories["resilient-health"].id,
        },
        {
            "slug": "sponge-city-thermal-corridors",
            "title": "Sponge-City Gravel & Canopy Corridors",
            "summary": "Permeable mineral-biochar cycling paths integrated with urban wetlands that cool peak summer heat by 4.5°C.",
            "impact_description": "Connects suburban neighborhoods to city centers with flood-resilient active mobility.",
            "ethical_considerations": "Equitable routing prioritizes historically under-shaded heat-island districts first.",
            "year_introduced": 2032,
            "year_horizon": 2041,
            "trl_level": 7,
            "origin_region": "Mediterranean & Rhine Basin",
            "artifact_code": "H46-ART-008",
            "tags": ["adaptation", "gravel-greenways", "urban-cooling"],
            "exhibition_id": exhibitions["living-horizon-2046"].id,
            "category_id": categories["circular-mobility"].id,
        },
        {
            "slug": "cooperative-thermal-microgrids",
            "title": "Neighborhood Thermal & Solar Commons",
            "summary": "Shared seasonal borehole heat storage paired with community-owned rooftop solar and dynamic load shifting.",
            "impact_description": "Slashed winter heating bills by 62% while protecting vulnerable households from energy poverty.",
            "ethical_considerations": "Democratic one-household-one-vote governance prevents speculative pricing.",
            "year_introduced": 2034,
            "year_horizon": 2044,
            "trl_level": 8,
            "origin_region": "Denmark & Northern France",
            "artifact_code": "H46-ART-009",
            "tags": ["energy-commons", "climate", "solidarity"],
            "exhibition_id": exhibitions["living-horizon-2046"].id,
            "category_id": categories["ecological-transition"].id,
        },
        {
            "slug": "community-biomonitoring-observatory",
            "title": "Participatory Planetary Health Observatory",
            "summary": "Open environmental genomics and air-water sensor network linking citizen labs with public health clinics.",
            "impact_description": "Provides early heatwave, pollen, and pathogen alerts tailored for respiratory-sensitive residents.",
            "ethical_considerations": "Aggregates ecological signals only—zero individual health surveillance.",
            "year_introduced": 2036,
            "year_horizon": 2046,
            "trl_level": 5,
            "origin_region": "Pan-European Citizen Science",
            "artifact_code": "H46-ART-010",
            "tags": ["public-health", "citizen-science", "2046"],
            "exhibition_id": exhibitions["living-horizon-2046"].id,
            "category_id": categories["resilient-health"].id,
        },
    ]
    for item in entries:
        if item["slug"] not in existing:
            session.add(InnovationModel(**item))


def _seed_knowledge_articles(session: Session) -> None:
    existing = {row.slug for row in session.scalars(select(KnowledgeArticleModel)).all()}
    entries = [
        {
            "slug": "kb-responsible-ai-frugal-design",
            "title": "Frugal & Accountable AI Design for 2046",
            "topic": "responsible_ai",
            "content": (
                "Responsible AI in HUMANITY 2046 prioritizes task-appropriateness, citation grounding, "
                "and energy sobriety. Rather than deploying massive generative models for every lookup, "
                "public institutions pair narrow retrieval over audited archives with explicit uncertainty bands."
            ),
            "source_name": "HUMANITY 2046 Ethics Advisory Panel",
            "source_reference": "Charter Section 2.1 — Frugal & Transparent AI",
            "source_url": "https://humanity2046.museum.example/charter/ai-ethics",
            "confidence_note": "High consensus across EU AI Act transparency principles and green-IT standards.",
            "keywords": ["ai", "ethics", "frugal", "uncertainty", "copilot", "energy", "transparent", "impact"],
            "recommendations": [
                "Prefer small or retrieval-grounded models whenever factual traceability matters.",
                "Always inspect primary sources cited by an AI system before acting on its summary.",
            ],
        },
        {
            "slug": "kb-ai-detection-limits",
            "title": "Why Automated AI Detectors Cannot Be Trusted Alone",
            "topic": "media_literacy",
            "content": (
                "Empirical benchmarks consistently show that automated 'AI text or image detectors' suffer from "
                "high false-positive rates—especially against non-native writers—and rapid evasion via minor paraphrasing. "
                "Reliable verification therefore focuses on provenance (cryptographic signatures, primary sources, "
                "independent corroboration) rather than guessing whether phrasing feels synthetic."
            ),
            "source_name": "Civic Media Literacy Observatory",
            "source_reference": "Briefing Note #14 — Provenance Over Detection",
            "source_url": "https://humanity2046.museum.example/research/provenance-over-detection",
            "confidence_note": "Strongly supported by peer-reviewed evaluations of detector error rates.",
            "keywords": ["human", "detector", "detection", "fake", "deepfake", "provenance", "verify", "verification", "c2pa"],
            "recommendations": [
                "Complete a 5–8 question Human or AI? session to practice lateral reading.",
                "Check original publication URLs, author accountability, and primary data links.",
            ],
        },
        {
            "slug": "kb-climate-urban-resilience-2046",
            "title": "Climate Adaptation & Urban Resilience Toward 2046",
            "topic": "ecological_transition",
            "content": (
                "By 2046, resilient cities combine passive cooling (permeable sponge pavements, tree canopies, "
                "albedo roofs), cooperative thermal microgrids, and modal shift away from heavy private vehicles "
                "toward walking, rail, and all-weather gravel/cargo cycling."
            ),
            "source_name": "IPCC & European Resilient Cities Synthesis",
            "source_reference": "Museum Dossier CLIM-2046-A",
            "source_url": "https://humanity2046.museum.example/dossiers/urban-resilience-2046",
            "confidence_note": "Projections carry regional uncertainty depending on 2026–2035 emissions trajectories.",
            "keywords": ["climate", "2046", "transition", "heatwave", "city", "ecological", "energy", "carbon", "microgrid"],
            "recommendations": [
                "Explore the Living Horizon 2046 exhibition timeline for concrete urban solutions.",
                "Pledge a low-carbon commute commitment in your Future Passport.",
            ],
        },
        {
            "slug": "kb-circular-gravel-mobility",
            "title": "Circular Mobility: Why Gravel Bicycles Endure",
            "topic": "circular_mobility",
            "content": (
                "Gravel bicycles built around standardized chromoly steel or recyclable aluminum frames, "
                "external cable routing, and widely available mechanical drivetrains achieve repairability scores "
                "above 8.5/10. Unlike proprietary e-frames with bonded batteries, modular gravel bikes can be "
                "serviced for decades and adapted from commuting to bikepacking."
            ),
            "source_name": "Alpine Mobility Repair Cooperative",
            "source_reference": "Lifecycle Assessment Report MOB-09",
            "source_url": "https://humanity2046.museum.example/mobility/gravel-lca",
            "confidence_note": "Measured across 1,200 community workshop repairs (2024–2026).",
            "keywords": ["gravel", "bicycle", "bike", "mobility", "repair", "repairability", "commute", "bikepacking"],
            "recommendations": [
                "Use the Smart Sport Advisor endpoint to match frame size, usage, and maintenance schedule.",
                "Check tire pressure weekly and clean/lube the chain every 150–250 km in wet conditions.",
            ],
        },
        {
            "slug": "kb-circular-sports-socks",
            "title": "Circular Textile Care for High-Endurance Sports Socks",
            "topic": "circular_sport",
            "content": (
                "Sports socks wear out primarily at the heel and toe box due to friction and high-heat drying. "
                "Choosing reinforced recycled merino or Tencel-polyamide knits, washing cold inside a mesh bag, "
                "air drying, and darning early wear spots can triple usable lifespan and cut microfiber shedding."
            ),
            "source_name": "Vosges Circular Textile Lab",
            "source_reference": "Care & Fiber Recovery Guide TEX-04",
            "source_url": "https://humanity2046.museum.example/sport/socks-circularity",
            "confidence_note": "High empirical reliability from textile abrasion testing.",
            "keywords": ["socks", "sock", "sport", "textile", "merino", "wash", "darning", "second-life", "running"],
            "recommendations": [
                "Consult Smart Sport Advisor for sports socks matched to your shoe size and terrain.",
                "Wash at 30°C without fabric softener and air dry flat to preserve elastic recovery.",
            ],
        },
        {
            "slug": "kb-accessibility-break-barriers",
            "title": "Breaking Physical and Digital Barriers Together",
            "topic": "inclusive_society",
            "content": (
                "Accessibility barriers emerge when environments assume a single standard body or sensory channel. "
                "Combining WCAG-compliant digital interfaces, plain-language signage, step-free transit, and "
                "low-cost adaptive hardware improves usability for disabled and non-disabled visitors alike."
            ),
            "source_name": "Universal Design & Inclusion Guild",
            "source_reference": "Museum Accessibility Framework ACC-2026",
            "source_url": "https://humanity2046.museum.example/inclusion/universal-design",
            "confidence_note": "Aligned with EN 301 549 and WCAG 2.2 AA standards.",
            "keywords": ["accessibility", "barrier", "barriers", "inclusion", "wcag", "disability", "universal"],
            "recommendations": [
                "Play Break the Barriers and submit your score to unlock inclusion achievements.",
                "Audit digital tools for keyboard navigation, color contrast, and screen-reader labels.",
            ],
        },
        {
            "slug": "kb-future-passport-privacy",
            "title": "Privacy-by-Design in the Anonymous Future Passport",
            "topic": "future_passport",
            "content": (
                "HUMANITY 2046's Future Passport tracks museum exploration, achievements, and real-world "
                "commitments using a random pseudonymous visitor code—storing zero names, emails, or IP addresses. "
                "Civic engagement does not require surveillance."
            ),
            "source_name": "HUMANITY 2046 Data Stewardship Team",
            "source_reference": "Privacy Architecture Spec PRIV-01",
            "source_url": "https://humanity2046.museum.example/passport/privacy",
            "confidence_note": "Verified by backend schema design (pseudonymous visitor_code only).",
            "keywords": ["passport", "anonymous", "privacy", "commitment", "points", "achievements", "visitor"],
            "recommendations": [
                "Create an anonymous Future Passport and save your visitor_code locally.",
                "Pledge one measurable real-world commitment before leaving the museum.",
            ],
        },
    ]
    for item in entries:
        if item["slug"] not in existing:
            session.add(KnowledgeArticleModel(**item))


def _seed_detective_questions(session: Session) -> None:
    existing = {row.slug for row in session.scalars(select(DetectiveQuestionModel)).all()}
    entries = [
        {
            "slug": "q-polished-climate-chart",
            "title": "The Viral 2046 Temperature Graphic",
            "scenario_type": "data_visualization",
            "prompt_context": "A social post shares a sleek infographic claiming coastal cities cooled by 3°C in 18 months.",
            "media_excerpt": "Graphic footer says: 'Source: Global Climate Institute 2032'. No dataset URL or methodology is visible.",
            "question_text": "What is your most reliable first verification step?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Run the image through an online 'AI art detector' and trust its percentage.",
                    "verification_habit": "Detector overreliance",
                    "points": 1,
                    "dimension": "overreliance_avoidance",
                    "feedback": "Automated detectors cannot verify whether data is accurate or fabricated, and image classifiers fail on edited charts.",
                },
                {
                    "option_id": "b",
                    "label": "Search for the named institute and locate the primary report or raw dataset directly.",
                    "verification_habit": "Primary source tracing",
                    "points": 3,
                    "dimension": "source_verification",
                    "feedback": "Excellent. Tracing named institutions to their primary publications immediately exposes fabricated citations or cherry-picked baselines.",
                },
                {
                    "option_id": "c",
                    "label": "Assume it is real because the typography and color palette look professional.",
                    "verification_habit": "Surface polish bias",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Visual polish is trivial to generate with both design templates and generative models.",
                },
            ],
            "best_option_id": "b",
            "pedagogical_explanation": "Both human designers and AI tools can produce slick infographics. Only checking the underlying dataset confirms whether the claim holds.",
            "verification_takeaway": "Follow the citation back to its primary source.",
        },
        {
            "slug": "q-synthetic-council-audio",
            "title": "Leaked Municipal Voice Memo",
            "scenario_type": "audio_clip",
            "prompt_context": "Before a local bike-lane vote, a 22-second voice clip circulates allegedly showing the mayor cancelling all transit projects.",
            "media_excerpt": "Audio sounds slightly metallic on consonants; posted by a brand-new anonymous account with 'URGENT SHARE' in the caption.",
            "question_text": "How should you evaluate this clip before sharing?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Listen closely for robotic breathing; if it sounds natural to your ear, it must be authentic.",
                    "verification_habit": "Intuition-only listening",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Modern voice cloning easily mimics natural breathing, while real phone recordings often sound metallic.",
                },
                {
                    "option_id": "b",
                    "label": "Check municipal meeting minutes, official statements, and multiple independent local newsrooms.",
                    "verification_habit": "Lateral corroboration",
                    "points": 3,
                    "dimension": "provenance_awareness",
                    "feedback": "Strong practice. High-stakes policy reversals always leave an institutional record and multi-outlet reporting.",
                },
                {
                    "option_id": "c",
                    "label": "Share it immediately with a disclaimer 'not sure if real, thoughts?'",
                    "verification_habit": "Unverified amplification",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Amplifying unverified claims with a disclaimer still spreads false urgency.",
                },
            ],
            "best_option_id": "b",
            "pedagogical_explanation": "Audio artifacts can appear in genuine compressed calls, and clean voice clones can fool human ears. Lateral reading is decisive.",
            "verification_takeaway": "Cross-check urgent viral leaks against independent records.",
        },
        {
            "slug": "q-student-essay-detector",
            "title": "The '94% AI-Written' Accusation",
            "scenario_type": "text_attribution",
            "prompt_context": "A community forum moderator flags a non-native English contributor's essay because a free detector scored it '94% AI-generated'.",
            "media_excerpt": "The essay uses formal transitions like 'Moreover' and 'In conclusion', and cites two local bicycle workshops.",
            "question_text": "What is the most sound conclusion to draw from the detector score?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Treat 94% as near-certain proof that a human did not write it.",
                    "verification_habit": "Blind trust in detectors",
                    "points": 0,
                    "dimension": "overreliance_avoidance",
                    "feedback": "False positives are well-documented on structured prose and non-native academic writing.",
                },
                {
                    "option_id": "b",
                    "label": "Recognize detectors are unreliable; evaluate factual accuracy, local citations, and dialogue with the author if needed.",
                    "verification_habit": "Detector skepticism",
                    "points": 3,
                    "dimension": "overreliance_avoidance",
                    "feedback": "Spot on. Detectors measure statistical predictability, not authorship, and must never be used as sole proof.",
                },
                {
                    "option_id": "c",
                    "label": "Run the text through three more free web detectors and take the majority vote.",
                    "verification_habit": "Correlated tool fallacy",
                    "points": 1,
                    "dimension": "overreliance_avoidance",
                    "feedback": "Multiple detectors often share similar perplexity heuristics and fail on the same writing styles.",
                },
            ],
            "best_option_id": "b",
            "pedagogical_explanation": "No AI text detector offers reliable certainty. Formal phrasing often triggers false positives.",
            "verification_takeaway": "Never treat an AI-detector score as conclusive evidence.",
        },
        {
            "slug": "q-hallucinated-doi-citation",
            "title": "Impressive Medical Abstract with a Clean DOI",
            "scenario_type": "scientific_claim",
            "prompt_context": "An assistant summarizes a study proving a micro-algae pill cures chronic fatigue in 48 hours, complete with authors and DOI.",
            "media_excerpt": "Citation reads: 'Martin et al., 2025, Journal of Bio-Resilience, DOI: 10.1099/jbr.2025.88412'.",
            "question_text": "Which check protects you best against plausible-looking citation hallucinations?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Resolve the DOI directly via doi.org and verify that the paper, authors, and claim actually exist.",
                    "verification_habit": "Identifier resolution",
                    "points": 3,
                    "dimension": "source_verification",
                    "feedback": "Exact right move. Language models frequently invent realistic author names, journal titles, and DOIs.",
                },
                {
                    "option_id": "b",
                    "label": "Accept the citation because a formatted DOI string looks authentic.",
                    "verification_habit": "Format-over-substance bias",
                    "points": 0,
                    "dimension": "source_verification",
                    "feedback": "Syntactically valid DOIs and ISBNs are easy to hallucinate without pointing to any real publication.",
                },
                {
                    "option_id": "c",
                    "label": "Ask the same chatbot 'Are you sure this paper is real?'",
                    "verification_habit": "Circular self-verification",
                    "points": 1,
                    "dimension": "source_verification",
                    "feedback": "A model cannot reliably verify its own outputs without external lookup; it may double down or guess.",
                },
            ],
            "best_option_id": "a",
            "pedagogical_explanation": "Plausible bibliographic formatting is a classic trap. Resolving identifiers in external registries is fast and definitive.",
            "verification_takeaway": "Always resolve DOIs, URLs, and legal references externally.",
        },
        {
            "slug": "q-recycled-disaster-photo",
            "title": "Flood Photo Circulating During a Heatwave",
            "scenario_type": "visual_context",
            "prompt_context": "A dramatic photo of submerged metro stairs goes viral alongside claims that Lyon's metro flooded this morning.",
            "media_excerpt": "Image shows authentic water reflections, real commuters, and no six-fingered hands.",
            "question_text": "Why isn't checking for 'AI anatomy glitches' enough here?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Because real photos from past years or other cities are often reposted out of context; reverse image search is needed.",
                    "verification_habit": "Context & reverse search",
                    "points": 3,
                    "dimension": "provenance_awareness",
                    "feedback": "Correct! Miscontextualized real photography is often more persuasive than synthetic images.",
                },
                {
                    "option_id": "b",
                    "label": "Because if there are no distorted hands, the photo definitely happened today in Lyon.",
                    "verification_habit": "Artifact-checklist trap",
                    "points": 0,
                    "dimension": "provenance_awareness",
                    "feedback": "Even non-AI photos are routinely mislabeled by time or location.",
                },
                {
                    "option_id": "c",
                    "label": "Check whether the caption uses emojis, since AI posts always use emojis.",
                    "verification_habit": "Superficial style heuristic",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Writing quirks like emojis or em-dashes do not determine factual truth or provenance.",
                },
            ],
            "best_option_id": "a",
            "pedagogical_explanation": "False context (cheapfakes) requires zero generative AI. Reverse image search and signage checks verify place and time.",
            "verification_takeaway": "Verify when and where a real image was taken via reverse search.",
        },
        {
            "slug": "q-c2pa-provenance-badge",
            "title": "Reading a Cryptographic Content Credential",
            "scenario_type": "provenance_metadata",
            "prompt_context": "A documentary photo carries a C2PA Content Credential showing it was captured on Camera X and cropped in an editor.",
            "media_excerpt": "Credential status: 'Valid signature by Press Cooperative; edits recorded: crop & exposure'.",
            "question_text": "What does a valid Content Credential actually tell you?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "It guarantees the photo's headline interpretation is 100% unbiased truth.",
                    "verification_habit": "Over-interpreting cryptography",
                    "points": 1,
                    "dimension": "provenance_awareness",
                    "feedback": "Cryptographic provenance proves who signed the asset and what edits occurred—not whether the framing or caption is honest.",
                },
                {
                    "option_id": "b",
                    "label": "It verifies the signing entity and recorded edit history, which you still pair with editorial context.",
                    "verification_habit": "Calibrated provenance literacy",
                    "points": 3,
                    "dimension": "provenance_awareness",
                    "feedback": "Exactly right. Provenance metadata establishes chain of custody, while human critical thinking evaluates framing and context.",
                },
                {
                    "option_id": "c",
                    "label": "Any crop means the photo was entirely generated by AI.",
                    "verification_habit": "Misreading edit logs",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Routine photojournalism adjustments like cropping or exposure balancing are normal.",
                },
            ],
            "best_option_id": "b",
            "pedagogical_explanation": "Provenance credentials authenticate chain of custody, not moral or narrative truth. Both layers work together.",
            "verification_takeaway": "Use provenance credentials for chain of custody, plus context checks for meaning.",
        },
        {
            "slug": "q-too-good-battery-breakthrough",
            "title": "Miracle 10,000-km Gravel E-Bike Battery Post",
            "scenario_type": "tech_hype",
            "prompt_context": "A viral thread announces a 200-gram solid-state battery shipping next week for 29 EUR.",
            "media_excerpt": "Comments are disabled; purchase link goes to a newly registered domain asking for direct crypto transfer.",
            "question_text": "Which combination of signals should trigger calibrated skepticism?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Physical energy-density implausibility, missing peer/regulatory validation, and high-pressure unverified checkout.",
                    "verification_habit": "Multi-signal critical triage",
                    "points": 3,
                    "dimension": "skepticism_calibration",
                    "feedback": "Great calibration: physics constraints + absence of independent engineering coverage + shady payment rails are decisive red flags.",
                },
                {
                    "option_id": "b",
                    "label": "Buy one right away because 2046 technology arrives fast.",
                    "verification_habit": "FOMO hype susceptibility",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Scam campaigns exploit futuristic optimism and urgency.",
                },
                {
                    "option_id": "c",
                    "label": "Ask an AI detector if the product description was written by a human.",
                    "verification_habit": "Irrelevant detection check",
                    "points": 1,
                    "dimension": "overreliance_avoidance",
                    "feedback": "A human scammer writes persuasive copy too; authorship style doesn't test physical viability.",
                },
            ],
            "best_option_id": "a",
            "pedagogical_explanation": "Evaluating extraordinary technical claims requires plausibility checks and independent testing evidence.",
            "verification_takeaway": "Combine domain plausibility with independent corroboration.",
        },
        {
            "slug": "q-open-archive-comparison",
            "title": "Conflicting Quotes in a Museum Debate",
            "scenario_type": "quote_verification",
            "prompt_context": "Two posts quote the same 2026 climate policy report with opposite conclusions.",
            "media_excerpt": "Post 1 uses a cropped screenshot of paragraph 4; Post 2 summarizes the whole executive section without linking it.",
            "question_text": "How do you resolve the contradiction responsibly?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Pick whichever post has more likes and reposts.",
                    "verification_habit": "Social proof fallacy",
                    "points": 0,
                    "dimension": "source_verification",
                    "feedback": "Popularity metrics measure engagement, not accuracy.",
                },
                {
                    "option_id": "b",
                    "label": "Locate the original policy report PDF and read paragraph 4 inside its full section context.",
                    "verification_habit": "Contextual primary reading",
                    "points": 3,
                    "dimension": "source_verification",
                    "feedback": "Reading the surrounding paragraphs exposes selective quoting immediately.",
                },
                {
                    "option_id": "c",
                    "label": "Assume both posts are AI-generated bots and ignore the topic.",
                    "verification_habit": "Cynical disengagement",
                    "points": 1,
                    "dimension": "skepticism_calibration",
                    "feedback": "Blanket cynicism is as unhelpful as blind trust; primary verification resolves the ambiguity.",
                },
            ],
            "best_option_id": "b",
            "pedagogical_explanation": "Healthy skepticism is investigative, not nihilistic. Checking full primary context resolves selective framing.",
            "verification_takeaway": "Read quoted excerpts in their full original context.",
        },
        {
            "slug": "q-synthetic-satellite-wildfire",
            "title": "Satellite Map With Missing Metadata",
            "scenario_type": "geospatial_imagery",
            "difficulty": "expert",
            "category": "synthetic_audio_visual",
            "prompt_context": "A viral post shows an infrared thermal map claiming an entire coastal reserve burned overnight, citing 'Copernicus Live Feed'.",
            "media_excerpt": "Timestamp strip is cropped out, river geometry looks subtly warped, and Copernicus EFFIS active-fire portal shows zero alerts in that basin.",
            "question_text": "What is the strongest verification conclusion?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Cross-check official Copernicus EFFIS / national fire agency maps and inspect landmark geometry before sharing.",
                    "verification_habit": "Authoritative geospatial corroboration",
                    "points": 3,
                    "dimension": "provenance_awareness",
                    "feedback": "Correct. Satellite claims should be checked against open earth-observation portals and physical landmarks.",
                },
                {
                    "option_id": "b",
                    "label": "Share it immediately because thermal colors look alarming and urgent.",
                    "verification_habit": "Urgency panic bias",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Alarming false-color imagery is frequently reposted from old seasons or generated synthetically.",
                },
                {
                    "option_id": "c",
                    "label": "Measure JPEG compression noise and treat low noise as proof of authenticity.",
                    "verification_habit": "Single-forensic overreach",
                    "points": 1,
                    "dimension": "overreliance_avoidance",
                    "feedback": "Social platforms recompress every uploaded image, erasing or altering compression artifacts.",
                },
            ],
            "best_option_id": "a",
            "pedagogical_explanation": "Geospatial misinformation exploits cropped timestamps and high-contrast palettes. Open earth-observation registries resolve it fast.",
            "verification_takeaway": "Verify geospatial claims against official earth-observation portals.",
        },
        {
            "slug": "q-biotech-preprint-spin",
            "title": "Preprint Press Release vs. Peer Review",
            "scenario_type": "scientific_claim",
            "difficulty": "expert",
            "category": "scientific_integrity",
            "prompt_context": "A newsletter claims 'University researchers confirm microplastic-eating enzymes eliminate ocean plastic by 2030', linking an unreviewed 4-page preprint.",
            "media_excerpt": "The preprint actually tested 12 mg of PET film in a 45°C lab flask over 72 hours—no marine field trial was conducted.",
            "question_text": "Which reading practice prevents falling for headline exaggeration?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Check peer-review status, experimental scale, and boundary conditions inside the methods section.",
                    "verification_habit": "Methods-level reading",
                    "points": 3,
                    "dimension": "source_verification",
                    "feedback": "Spot on. Checking sample size, temperature, and lab-vs-field boundaries immediately calibrates headline claims.",
                },
                {
                    "option_id": "b",
                    "label": "Accept the newsletter summary because a university name appears in the header.",
                    "verification_habit": "Institutional halo bias",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Even real preprints from respected institutions are often overstated in secondary hype headlines.",
                },
                {
                    "option_id": "c",
                    "label": "Ask an AI detector whether the newsletter writer used ChatGPT.",
                    "verification_habit": "Authorship-truth conflation",
                    "points": 1,
                    "dimension": "overreliance_avoidance",
                    "feedback": "Whether a human or AI wrote the summary, only checking the underlying methods reveals the true scientific scope.",
                },
            ],
            "best_option_id": "a",
            "pedagogical_explanation": "Scientific literacy means separating narrow lab bench results from planetary-scale deployment claims.",
            "verification_takeaway": "Inspect peer-review status and experimental boundary conditions.",
        },
        {
            "slug": "q-open-hardware-safety-review",
            "title": "Unverified DIY Medical Firmware",
            "scenario_type": "tech_claims",
            "difficulty": "foundation",
            "category": "tech_claims",
            "prompt_context": "An anonymous forum thread promotes a one-click firmware patch claiming to double prosthetic battery torque.",
            "media_excerpt": "No safety testing data, no checksum signature, and maintainers of the open-source prosthetic project issued a warning.",
            "question_text": "What is the safest, most responsible action?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Verify official repository releases, cryptographic checksums, and certified safety documentation.",
                    "verification_habit": "Supply-chain & maintainer check",
                    "points": 3,
                    "dimension": "source_verification",
                    "feedback": "Excellent. Open hardware safety depends on signed releases and verified engineering validation.",
                },
                {
                    "option_id": "b",
                    "label": "Install it immediately because the forum post has 200 upvotes.",
                    "verification_habit": "Crowd-vote trust",
                    "points": 0,
                    "dimension": "skepticism_calibration",
                    "feedback": "Forum upvotes can be gamed and never substitute for safety engineering certification.",
                },
                {
                    "option_id": "c",
                    "label": "Check whether the code comments look human-written.",
                    "verification_habit": "Style over safety",
                    "points": 1,
                    "dimension": "overreliance_avoidance",
                    "feedback": "Code style does not verify electrical or mechanical safety limits.",
                },
            ],
            "best_option_id": "a",
            "pedagogical_explanation": "Assistive and medical open hardware requires rigorous maintainer verification and safety certification.",
            "verification_takeaway": "Verify signed releases and safety notices in official repositories.",
        },
        {
            "slug": "q-synthetic-quote-attribution",
            "title": "Attributed Quote With No Archive Trail",
            "scenario_type": "quote_verification",
            "difficulty": "foundation",
            "category": "media_provenance",
            "prompt_context": "A polished portrait card quotes an urban planner saying 'Public parks waste land better used for autonomous expressways.'",
            "media_excerpt": "The planner's published books advocate the exact opposite; no interview transcript or video contains the sentence.",
            "question_text": "How do you verify whether the quote is genuine?",
            "options_json": [
                {
                    "option_id": "a",
                    "label": "Search verbatim phrase in reputable archives and compare against the speaker's documented body of work.",
                    "verification_habit": "Archive & consistency check",
                    "points": 3,
                    "dimension": "source_verification",
                    "feedback": "Great verification habit. Fabricated quote cards are trivial to design and often invert a speaker's actual stance.",
                },
                {
                    "option_id": "b",
                    "label": "Trust the quote card because the portrait photo looks genuine.",
                    "verification_habit": "Visual association fallacy",
                    "points": 0,
                    "dimension": "provenance_awareness",
                    "feedback": "Pairing a real portrait with an invented quote is one of the oldest and easiest manipulation tactics.",
                },
                {
                    "option_id": "c",
                    "label": "Test if an AI detector flags the quote's single sentence.",
                    "verification_habit": "Short-text detector misuse",
                    "points": 0,
                    "dimension": "overreliance_avoidance",
                    "feedback": "Single-sentence text detection is statistically meaningless—neither humans nor tools can detect AI from one sentence.",
                },
            ],
            "best_option_id": "a",
            "pedagogical_explanation": "Short-text AI detection is unreliable. Tracing the verbatim quote to a primary interview or publication settles authenticity.",
            "verification_takeaway": "Verify attributed quotes in primary transcripts or archives.",
        },
    ]
    for item in entries:
        if item["slug"] not in existing:
            session.add(DetectiveQuestionModel(**item))


def _seed_achievements(session: Session) -> None:
    existing = {row.code for row in session.scalars(select(AchievementDefinitionModel)).all()}
    entries = [
        {
            "code": "first_step_2046",
            "title": "First Step to 2046",
            "description": "Complete your first activity in the HUMANITY 2046 Digital Museum.",
            "module": "passport",
            "points_reward": 20,
            "criteria_type": "activity_count",
            "criteria_threshold": 1,
            "badge_icon": "compass",
        },
        {
            "code": "barrier_breaker_rookie",
            "title": "Barrier Breaker",
            "description": "Break at least 10 accessibility barriers in a single Break the Barriers run.",
            "module": "barriers",
            "points_reward": 25,
            "criteria_type": "barriers_broken",
            "criteria_threshold": 10,
            "badge_icon": "shield-check",
        },
        {
            "code": "inclusion_champion_1000",
            "title": "Inclusion Champion",
            "description": "Reach a score of 1,000 or higher in Break the Barriers.",
            "module": "barriers",
            "points_reward": 40,
            "criteria_type": "barriers_score",
            "criteria_threshold": 1000,
            "badge_icon": "trophy",
        },
        {
            "code": "critical_verifier_80",
            "title": "Rigorous Provenance Verifier",
            "description": "Achieve at least 80% critical-thinking accuracy in a Human or AI? session.",
            "module": "detective",
            "points_reward": 35,
            "criteria_type": "detective_accuracy",
            "criteria_threshold": 80,
            "badge_icon": "search-check",
        },
        {
            "code": "first_real_pledge",
            "title": "Pledge in Action",
            "description": "Make your first real-world ecological or civic commitment in Future Passport.",
            "module": "passport",
            "points_reward": 25,
            "criteria_type": "commitment_count",
            "criteria_threshold": 1,
            "badge_icon": "leaf",
        },
        {
            "code": "promise_kept",
            "title": "Promise Kept",
            "description": "Mark a real-world commitment as completed in your Future Passport.",
            "module": "passport",
            "points_reward": 45,
            "criteria_type": "completed_commitments",
            "criteria_threshold": 1,
            "badge_icon": "award",
        },
        {
            "code": "museum_polymath",
            "title": "Museum Polymath",
            "description": "Engage with at least 4 distinct HUMANITY 2046 museum modules.",
            "module": "museum",
            "points_reward": 50,
            "criteria_type": "modules_visited",
            "criteria_threshold": 4,
            "badge_icon": "sparkles",
        },
        {
            "code": "steward_200_points",
            "title": "2046 Vanguard",
            "description": "Accumulate 200 or more Future Passport points.",
            "module": "passport",
            "points_reward": 30,
            "criteria_type": "total_points",
            "criteria_threshold": 200,
            "badge_icon": "star",
        },
    ]
    for item in entries:
        if item["code"] not in existing:
            session.add(AchievementDefinitionModel(**item))


def _seed_sport_products(session: Session) -> None:
    existing = {row.slug for row in session.scalars(select(SportProductModel)).all()}
    entries = [
        {
            "slug": "terraloop-merino-endurance-socks",
            "name": "TerraLoop Merino Endurance Socks",
            "category": "sports_socks",
            "tagline": "Reinforced circular trail & gravel socks engineered for long-distance durability.",
            "description": (
                "Knitted from 68% traceable recycled merino wool and 32% bio-based polyamide with "
                "high-density heel/toe cushioning and zero virgin elastane blends."
            ),
            "target_usages": ["long_distance_trail", "gravel_cycling", "running", "winter_hiking"],
            "supported_skill_levels": ["beginner", "intermediate", "advanced"],
            "available_sizes": ["35-38", "39-42", "43-46", "47-49"],
            "size_guide": {
                "35-38": "EU 35–38 (22.0–24.5 cm foot length)",
                "39-42": "EU 39–42 (24.6–27.0 cm foot length)",
                "43-46": "EU 43–46 (27.1–29.5 cm foot length)",
                "47-49": "EU 47–49 (29.6–31.5 cm foot length)",
            },
            "materials": ["68% Recycled Merino Wool", "32% Bio-Based Polyamide"],
            "price_eur": 22.0,
            "budget_tier": "mid_range",
            "repairability_score": 8.4,
            "repairability_notes": "Single-ply cuff and high-contrast heel weave simplify home darning with included repair yarn card.",
            "replaceable_parts": ["Darnable heel zone", "Darnable toe box", "Repair yarn spool included"],
            "maintenance_guide": [
                "Wash inside out at 30°C on wool/gentle cycle inside a microfiber-catching laundry bag.",
                "Never use fabric softeners or bleach—they coat merino fibers and cut breathability.",
                "Air dry flat away from direct radiators; inspect heel/toe friction zones monthly for early darning.",
            ],
            "second_life_options": [
                "Darn small toe/heel thinning immediately to extend life by 2+ seasons.",
                "Return worn pairs to TerraLoop textile take-back bins for mechanical fiber-to-insulation recycling.",
                "Repurpose single intact socks as bike chainstay wipes or handlebar travel covers.",
            ],
            "carbon_footprint_kg": 1.4,
            "specs": {
                "cuff_height": "18 cm mid-crew",
                "weight_pair_g": "58 g",
                "thermoregulation": "-5°C to 24°C",
            },
        },
        {
            "slug": "ecoknit-daily-commute-socks",
            "name": "EcoKnit Daily Active Socks",
            "category": "sports_socks",
            "tagline": "Breathable Tencel-cotton daily sports socks for commuting, gym, and light runs.",
            "description": (
                "Accessible everyday athletic sock combining eucalyptus Tencel lyocell with GOTS organic cotton "
                "for moisture wicking and gentle arch support."
            ),
            "target_usages": ["daily_commute", "gym_fitness", "running", "casual_cycling"],
            "supported_skill_levels": ["beginner", "intermediate"],
            "available_sizes": ["35-38", "39-42", "43-46"],
            "size_guide": {
                "35-38": "EU 35–38 snug arch fit",
                "39-42": "EU 39–42 snug arch fit",
                "43-46": "EU 43–46 snug arch fit",
            },
            "materials": ["55% Tencel Lyocell", "40% Organic Cotton", "5% Recycled Elastane"],
            "price_eur": 14.0,
            "budget_tier": "accessible",
            "repairability_score": 7.6,
            "repairability_notes": "Medium-gauge knit accepts standard cotton darning thread cleanly.",
            "replaceable_parts": ["Darnable toe seam", "Heel reinforcement patch"],
            "maintenance_guide": [
                "Wash cold (20–30°C) with mild liquid detergent after sweaty sessions.",
                "Skip tumble drying to protect elastic recovery and reduce energy draw.",
                "Trim loose pills gently rather than pulling threads.",
            ],
            "second_life_options": [
                "Patch early wear spots with visible sashiko darning.",
                "Donate clean unused spare socks to local community shelter drives.",
                "Compost or recycle cellulosic scraps via municipal textile collection.",
            ],
            "carbon_footprint_kg": 0.9,
            "specs": {
                "cuff_height": "14 cm quarter-crew",
                "weight_pair_g": "44 g",
                "thermoregulation": "10°C to 30°C",
            },
        },
        {
            "slug": "rhone-steel-gravel-allroad",
            "name": "Rhône 2046 Chromoly Gravel Bike",
            "category": "gravel_bicycle",
            "tagline": "Ultra-repairable steel gravel & bikepacking bicycle built for decades of mixed terrain.",
            "description": (
                "Double-butted 4130 chromoly steel frame with external cable routing, threaded BSA bottom bracket, "
                "UDH replaceable derailleur hanger, and clearance up to 48 mm tires."
            ),
            "target_usages": ["bikepacking", "mixed_terrain", "daily_commute", "long_distance_trail"],
            "supported_skill_levels": ["beginner", "intermediate", "advanced"],
            "available_sizes": ["XS", "S", "M", "L", "XL"],
            "size_guide": {
                "XS": "Rider height 155–164 cm (49 cm frame)",
                "S": "Rider height 165–172 cm (52 cm frame)",
                "M": "Rider height 173–180 cm (54 cm frame)",
                "L": "Rider height 181–188 cm (56 cm frame)",
                "XL": "Rider height 189–198 cm (58 cm frame)",
            },
            "materials": ["Recycled 4130 Chromoly Steel Frame", "Aluminum 6061 Modular Rims", "Natural Cork Bar Tape"],
            "price_eur": 1490.0,
            "budget_tier": "mid_range",
            "repairability_score": 9.4,
            "repairability_notes": (
                "100% standard non-proprietary fasteners, threaded BSA bottom bracket, mechanical disc brakes, "
                "and external cable guides serviceable at any neighborhood bike kitchen."
            ),
            "replaceable_parts": [
                "UDH derailleur hanger",
                "Threaded BSA bottom bracket",
                "External shift/brake cables & housing",
                "Mechanical disc brake pads",
                "32-spoke standard wheelset",
            ],
            "maintenance_guide": [
                "Check tire pressure weekly (2.6–3.4 bar for 42–45 mm gravel tires depending on load).",
                "Wipe drivetrain and apply dry/wet bio-lube every 150–250 km; measure chain stretch every 1,500 km.",
                "Inspect brake pad thickness monthly and verify rack/bottle bolt torque before bikepacking trips.",
                "Apply frame-saver wax inside steel tubes every 3 years in wet climates.",
            ],
            "second_life_options": [
                "Refurbish and upgrade drivetrain/wheelset independently without replacing the steel frame.",
                "Sell or transfer through certified community bike co-ops with full maintenance passport history.",
                "4130 steel frame is 100% infinitely recyclable in standard electric-arc steel mills at true end-of-life.",
            ],
            "carbon_footprint_kg": 98.0,
            "specs": {
                "drivetrain": "2x10 wide-range mechanical",
                "brakes": "Dual-piston mechanical disc 160 mm",
                "tire_clearance": "700x48c / 650x50b",
                "weight_kg": "11.2 kg",
            },
        },
        {
            "slug": "alpine-alloy-commuter-gravel",
            "name": "Alpine Commuter Gravel Lite",
            "category": "gravel_bicycle",
            "tagline": "Lightweight recycled-alloy gravel bike tuned for fast urban commuting and weekend dirt roads.",
            "description": (
                "Hydroformed 75%-recycled 6061 aluminum frame with carbon-flax fork, dynamo hub readiness, "
                "and full fender/rack mounts for year-round city and canal-path riding."
            ),
            "target_usages": ["daily_commute", "mixed_terrain", "fitness_gravel"],
            "supported_skill_levels": ["beginner", "intermediate"],
            "available_sizes": ["S", "M", "L", "XL"],
            "size_guide": {
                "S": "Rider height 162–172 cm",
                "M": "Rider height 173–180 cm",
                "L": "Rider height 181–188 cm",
                "XL": "Rider height 189–197 cm",
            },
            "materials": ["75% Recycled 6061 Aluminum", "Flax-Composite Fork", "Recycled Rubber Tires"],
            "price_eur": 1090.0,
            "budget_tier": "accessible",
            "repairability_score": 8.7,
            "repairability_notes": "Standardized headset bearings, replaceable hanger, and 1x10 clutch drivetrain reduce tuning complexity.",
            "replaceable_parts": [
                "Rear derailleur hanger",
                "1x10 cassette & chain",
                "Hydraulic mineral-oil brake pads",
                "Standard 27.2 mm seatpost",
            ],
            "maintenance_guide": [
                "Rinse road salt and grit off brakes and chain after rainy commutes.",
                "Check chain wear gauge every 1,200 km to preserve cassette life.",
                "Re-torque axle and stem bolts quarterly.",
            ],
            "second_life_options": [
                "Convert easily to a cargo/child-seat commuter thanks to reinforced rear dropouts.",
                "Trade in via municipal circular-bike refurbishing hubs for student fleets.",
                "Aluminum frame melts down cleanly into secondary alloy stock.",
            ],
            "carbon_footprint_kg": 112.0,
            "specs": {
                "drivetrain": "1x10 clutch mechanical",
                "brakes": "Hydraulic mineral-oil disc 160 mm",
                "tire_clearance": "700x42c with fenders",
                "weight_kg": "10.4 kg",
            },
        },
    ]
    for item in entries:
        if item["slug"] not in existing:
            session.add(SportProductModel(**item))


def _seed_sample_scores(session: Session) -> None:
    existing_count = session.scalars(select(GameScoreModel.id).limit(1)).first()
    if existing_count is not None:
        return
    samples = [
        GameScoreModel(
            player_alias="Ada-2046",
            visitor_code=None,
            game_mode="accessibility_sprint",
            score=1480,
            barriers_broken=18,
            duration_seconds=95,
            accuracy_rate=94.5,
        ),
        GameScoreModel(
            player_alias="GravelNomad",
            visitor_code=None,
            game_mode="inclusion_architect",
            score=1210,
            barriers_broken=15,
            duration_seconds=110,
            accuracy_rate=89.0,
        ),
        GameScoreModel(
            player_alias="TuringTactile",
            visitor_code=None,
            game_mode="accessibility_sprint",
            score=960,
            barriers_broken=12,
            duration_seconds=102,
            accuracy_rate=85.5,
        ),
    ]
    session.add_all(samples)


def _seed_time_capsules(session: Session) -> None:
    existing_count = session.scalars(select(TimeCapsuleModel.id).limit(1)).first()
    if existing_count is not None:
        return
    capsules = [
        TimeCapsuleModel(
            visitor_code=None,
            author_alias="Lina — Lyon 2026",
            category="ecological_hope",
            title="To the cyclists riding shaded corridors in 2046",
            message=(
                "Tonight we mapped our city's hottest avenues and dreamed of permeable canopy greenways. "
                "I hope when you open this in 2046, summer streets feel cool, safe, and alive with birdsong."
            ),
            target_year=2046,
            is_public=True,
            resonances_count=14,
        ),
        TimeCapsuleModel(
            visitor_code=None,
            author_alias="Nuitudiant Collective",
            category="technology_ethics",
            title="Keep intelligence frugal and accountable",
            message=(
                "We built HUMANITY 2046 to prove AI does not need to be opaque or wasteful. "
                "May your tools in 2046 still cite their sources, admit uncertainty, and serve human dignity."
            ),
            target_year=2046,
            is_public=True,
            resonances_count=22,
        ),
        TimeCapsuleModel(
            visitor_code=None,
            author_alias="Sami — Nantes FabLab",
            category="accessibility_vision",
            title="Every doorway without a step",
            message=(
                "Accessibility is not a checkbox at the end of a sprint—it is how we welcome everyone into the future. "
                "We hope tactile, quiet, and readable public spaces are simply normal in 2046."
            ),
            target_year=2046,
            is_public=True,
            resonances_count=19,
        ),
        TimeCapsuleModel(
            visitor_code=None,
            author_alias="Claire & Mateo",
            category="community_promise",
            title="Our 20-year repairability pact",
            message=(
                "We pledged tonight to fix rather than discard—starting with our bikes, laptops, and winter woolens. "
                "See you at the neighborhood repair café in 2046."
            ),
            target_year=2046,
            is_public=True,
            resonances_count=11,
        ),
    ]
    session.add_all(capsules)


if __name__ == "__main__":
    from app.infrastructure.database.session import SessionLocal

    with SessionLocal() as db_session:
        seed_database(db_session)
        print("Database seeded successfully.")

