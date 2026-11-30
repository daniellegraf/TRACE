# KOSMOSSCAN V13 — EVOLUTION, ANATOMY & LIVING CITIES

Date: 2026-11-30
Repository: daniellegraf/TRACE
Branch: kosmosscan-live
Application: kosmosscan/
Hosted by Render: https://kosmosscan-living-world.onrender.com

## Status

Experimental incremental V13 release. This is running source code, not a fully achieved open-ended evolutionary universe, full 3D game, scientifically validated biodiversity system or proven 100,000-agent simulator.

## High-priority stability repair

The V12 Species Explorer's "FÖLJ INDIVID" button zoomed the camera to the selected coordinates, but the automatic settlement-follow mechanism continued repositioning it. Additionally, each camera message synchronously forced a heavy worker render, and the main canvas rendered expensive anatomical paths every frame.

V13 introduces:
- Exclusive selected-organism tracking with persistent identity.
- Worker `followOrganism` requests and `frame.focus` positions.
- Selected organism always included even when it would otherwise be absent from deterministic LOD sampling.
- City-follow disabled while an individual is selected.
- Worker no longer performs a full synchronous render for every camera message.
- Camera messages throttled, main render loop capped according to scene complexity, organism sprites cached and memory capped.
- UI control to stop following individuals.
- Species selection, follow, camera updates, continued draw loop and movement tested through a synthetic browser DOM.
- Rendering exception guard to avoid one malformed asset killing the entire animation loop.

## Genetics and Darwinian model

The existing genome now supports a larger set of developmental modules, multiple regulatory parameters, tissue and timing instructions, 12 heritable quantitative loci, 4 founding regulatory values, chromosomal group assignments, gene expression interactions, environmental adaptation traits and mutation-history records. Mutation operators include regulator and point changes, functional transitions, duplications, deletions, novel modules, inversions, transpositions, symmetry shifts and parental crossover.

The phenotype is functionally tied to sensors, movement, manipulation, armor, acquisition, aquatic adaptation, predation, photosynthesis, symbiosis, maintenance cost, temperature preference and moisture preference.

Darwinian selection occurs through different reproductive success based on actual energy and local habitat fit. Locally compatible partners are required; random planet-wide mating is removed. Predatory and symbiotic interactions transfer conserved energy (minus a metabolic efficiency loss), rather than generating decorative species relations.

**Compatibility with the user's longstanding rule:** organism IDs and persistent simulation agents are not deleted or killed. Evolutionary selection is differential fecundity, survival constraints and activity, not population mortality. This is an artificial-world rule, not a complete Darwinian ecological model.

## Fix for long-run biological stagnation

Previously only every fourth terrain cell regenerated nutrition, which meant 75% of the planet could permanently deplete. The ecological recovery loop now updates all 20,160 cells, with rates depending on soil, moisture and sunlight. This was an actual simulation defect rather than a graphics issue.

## Graphics and cities

- V13 renderer in `v13-art.js`: procedural, anatomical creature silhouettes generated from real genome-expression nodes; membranes, eyes, armored plates, manipulators, cilia, gills, branches and body segments; stable identity-based offscreen body sprites.
- Detailed 2.5D buildings for all 15 currently modelled construction functions: isometric walls and roofs, doorways/windows, towers, agriculture and irrigation, production equipment, factories, docks, markets and labs.
- Actual founder/worker morphology affects the completed asset's persistent architectural lineage.
- Richer, higher-resolution world terrain presentation and legible forest, water, coast and highland distinctions without fog.
- New context-dependent planning rules choose land-use plots based on site type, preexisting structures, local terrain/water/soil and existing city morphology; recorded residential/agricultural/industrial/commercial/civic/research districts.
- Transport projects can produce documented internal streets connecting actual built structures; external roads remain terrain-aware and sourced from construction projects.
- City founders have ID, species lineage, habitat and aquatic construction adaptation.
- Organisms now gain experience-based work specializations and proficiencies that affect research, construction and gathering.
- City inspector displays occupational roles, constructed districts, founder details and real recent events.
- Organism inspector displays full functional body and actual genomic regulation, mutation history and ecology.
- Species Explorer has genome-derived creature portraits. Ecology panel shows the population's measured producer/grazer/predator/omnivore/symbiont roles and real in-simulation energy transfers.

## Internal tests

These are tests of the exact source code in a controlled JavaScript harness, **not an external real-browser GPU test**.

Example fixed-seed 20261230, 1,451 heartbeat calls:
- 7,670 individual organisms.
- 1,961 simulated genome-distance major lineages (not scientifically validated reproductive-isolation species).
- 33 settlements.
- 1,295 completed physical buildings.
- 594 internal constructed road segments.
- 150 completed market deliveries.
- 197 local sexual births and 7,348 clonal births.
- 22,872 nonlethal predator-prey interactions.
- No worker errors.

A separate synthetic browser-style interface test loaded the frontend and renderer, opened a species, clicked Follow Individual, then processed a moving selected agent. The map loop continued with no exception; the camera tracked the real organism's updated position (72,51 → 76,55) while the city remained at (80,40). Premium graphics passed a mocked Canvas API test for all 15 building functions and an inspected organism.

Node test files:
- tests/v12-smoke.cjs
- tests/v13-regression.cjs
- tests/v13-ui-follow.cjs
- tests/v13-ecology-longrun.cjs

GitHub Actions workflow at .github/workflows/kosmosscan-v12.yml includes these tests. Independent confirmation of CI execution is separate from the internal harness results.

## Still incomplete

- Physically accurate biomechanics, fully trained emergent brains and rigorously measurable species/isolation relationships.
- Fully simulated mortality and ecosystem recycling: this conflicts with the current persistent-no-deaths world rule.
- Functional automobile-like vehicles, manufacturing supply chains, multiple transport modes and true traffic path-following.
- Full-scale dynamically generated building grammars beyond the current 15 core functions.
- Complex market pricing, employment institutions, comprehensive legal/political dynamics and diplomacy.
- True 3D renderer, high-end animated character rigs, real touchscreen GPU performance benchmarks, and verified FPS across devices.
- Hundred-thousand-agent simulation, fully persistent save/replay stress tests and scientifically robust open-ended evolution.

**Verification discipline:** source compilation, real simulated runs, synthetic GUI Canvas test and Render deployment state have been checked. Full visual experience and interactions in a real browser remain to be inspected independently. Do not equate synthetic UI or worker testing with real browser FPS verification.
