# HUMANITY 2046 — Virtual Museum Frontend (La Nuit de l'Info 2026)

Expérience muséale virtuelle complète pour **HUMANITY 2046 (2006–2046)**, construite dans une esthétique de musée historique chaleureuse (beige calcaire, crème, ivoire, laiton antique et brun profond), connectée au backend FastAPI (`/api/v1`).

## Parcours Architectural du Musée
- **`/` — Parvis & Entrée du Musée** : Façades dorées, accueil audio et retrait du billet anonyme.
- **`/hall` — Grand Hall & Rotonde d'Accueil** : Orientation dans la rotonde, 3 parcours guidés, répertoire visuel des ailes et plan interactif.
- **`/museum` — Galeries des Réussites (Aile Ouest)** : Vitrines photographiques, recherche, filtres TRL, frise chronologique 2026–2046, cartels audio, points d'inspection cliquables et sauvegarde en collection.
- **`/impact-ai` — Cabinet du Guide IMPACT AI** : Médiateur scientifique sourcé avec incertitude explicite et classeur d'archives ouvertes.
- **`/detective` — Salle III : Humain ou IA ?** : Enquête interactive de 5 à 8 dossiers sur la provenance et l'esprit critique.
- **`/barriers` — Pavillon IV : Break the Barriers** : Exposition spéciale avec borne **Casse-Briques Canvas** + mode **Sprint Clavier Accessible**, classement en direct et sceaux.
- **`/sport-advisor` — Salle V : Galerie Innovation Sport Circulaire** : Vitrines interactives (vélo Gravel chromoly & chaussettes mérinos) avec points d'inspection cliquables et configurateur de réparabilité/seconde vie.
- **`/horizon-2046` — Coupole VI : Salle Finale Horizon 2046** : Panorama d'éco-cité 2046 avec repères interactifs et synthèse des futurs.
- **`/passport` — Carnet de Collection & Passeport du Futur** : Objets sauvegardés, sceaux, engagements citoyens et impression du carnet.

## Fonctionnalités Transversales
- **Plan interactif des salles** (`FloorPlanModal.tsx`) avec suivi des salles visitées.
- **Audio-guide de salle & de cartel** (`MuseumExperienceContext.tsx` via Web Speech API + transcription).
- **Barre d'accessibilité universelle** (`AccessibilityContext.tsx` : texte agrandi, contraste renforcé, espacement lecture, réduction d'animations).

## Lancement local

```bash
npm install
cp .env.example .env
npm run dev
```

Application disponible sur `http://localhost:5173`.
