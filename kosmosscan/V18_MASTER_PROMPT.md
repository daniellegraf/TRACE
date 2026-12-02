# KOSMOSSCAN V18 — THE LIVING CIVILIZATION & ARCHITECTURE ENGINE
## MASTER IMPLEMENTATION PROMPT · 2026-12-02

**Repository:** `daniellegraf/TRACE`  
**Branch:** `kosmosscan-live`  
**Root:** `kosmosscan/`  
**Primary goal:** Build MORE, build MORE DISTINCT things, and make all evolution, economy, transport, ecology and city systems genuinely coherent.  
**Language:** Swedish interface, English technical internals.

### 0 — NON-NEGOTIABLE MISSION

Evolve KosmosScan from a sparse, intermittently building simulation into an observable, densely developing world with interconnected settlements, distinct districts, active workers, real resources, realistic habitats, persistent named organisms, rich architecture and differentiated transport.

The world may change rapidly at high speed, but **time acceleration must execute real simulation work**. Do not silently add fictional citizens, assets, freight, companies, roads, historical events or animal movements to improve presentation. Every visible entity must have a persistent identity and an originating cause. Existing save files, lineages and user controls must survive the upgrade.

### 1 — BUILD MUCH MORE, WITHOUT CHEATING

- Remove arbitrary global throughput bottlenecks. Scale useful parallel labor with actual eligible people, skills, material stock, tools, technology, energy, transport and nearby jobs.
- Permit multiple concurrent building sites per settlement, with project priority, material reservations, contractor/worker assignment, per-site labor, weather/terrain restrictions, staged completion, and traceable authorship.
- Implement a **construction pipeline**: need → planning → geologically valid lot → material logistics → builder dispatch → foundation → shell → utilities → completion → occupation/production → maintenance/expansion.
- Make the housing pressure computed from **real occupied and available dwelling capacity**. Do not multiply the same bed capacity several times.
- New settlements receive only supplies genuinely brought by their founders. Existing clan inventories must be debited when supplies are transferred.
- In an established, supplied city with a sufficient population, several sites should visibly progress at once. In resource-poor villages, scarcity must be understandable, not an unexplained freeze.
- A project can be paused for explicit reasons: missing materials, insufficient skilled labor, inaccessible terrain, absent road, unavailable energy, or conflicts over land.
- Eliminate resource duplication; demonstrate mass-balance invariants and worker-linked building credits.
- Refurbishment, demolition, adaptive reuse and vertical additions are distinct real projects, not instant asset mutations.

### 2 — VAST BUILDING VARIETY

Extend the existing 19 functional categories with **hundreds of feasible, visually distinguishable architectural forms** over time. V18 begins with the integrated `life-architecture-v18.js` typology library (92 persistent variations). Expand it through gameplay with new mechanics, not by indiscriminately spawning icons.

Architecture includes:
- **Housing:** cottages, timber houses, stone houses, rowhouses, courtyards, apartments, towers, stilt houses, villas and organically adapted habitats.
- **Industry & trade:** sawmills, carpenter yards, workshops, warehouses, fabrication centers, food shops, markets, malls and real production spaces.
- **Food & ecology:** farm plots, orchards, greenhouses, terraced agriculture, community gardens and food storage.
- **Civic & cultural:** schools, academies, archives, councils, clinics, libraries, observatories, community halls and public squares.
- **Transport & infrastructure:** roads, intersections, bridges where traversable, stations, depots, docks, rail yards, airfields and transport logistics.
- **Energy & future technology:** working generation, grids, research buildings, genuine production lines, advanced construction and eventually space infrastructure where technological prerequisites are met.

Buildings differ by builder heritage, technology, region, terrain, climate, material, age, floor count, footprint, street placement, roofline, facade and function. Use strong silhouettes visible at planet zoom AND details visible when zoomed into a single building. Building forms must remain deterministic, serializable and identical after refresh.

Introduce a typed distinction between **functional kind**, **architectural archetype** and **economic institution**. A greenhouse is still a farm if it performs farming; a solar installation is not an unlimited fuel source. A painted road is never an authorized transport route.

### 3 — GENUINELY EMERGENT CITY GROWTH

- Settlements gradually form neighborhoods: residential, agricultural, commercial, civic, industrial, research, port and transit zones as supported by actual structures.
- Permit different urban shapes: villages, linear river towns, grid towns, radial cities, industrial towns, coastal ports, mountain communities, ecologically integrated settlements and eventually megacities.
- Geography controls construction: no terrestrial houses on water unless built on constructed supports; no factories on inaccessible slopes; no sea bridges without a genuine link.
- Display sidewalks, street edges, junctions, bridges, plazas and parks only when their physical networks exist.
- Make street networks and building entrances serve actual navigation and city logistics.
- Let multiple cities within the same culture diversify independently. Population, workers, families, economic opportunities, resources, geography and transport decide how cities grow.
- Avoid universal spawn centers: people belong to households, work sites, schools, hospitals, shops and transport hubs, moving because of actual needs.

### 4 — ECONOMY, SUPPLY CHAINS & JOBS

- Keep wood → lumber → construction material and traceable trades functioning; expand to realistic additional finite input chains only after accounting exists.
- Link forestry, farming, fabrication, storage, energy, deliveries and building sites to named workers and finite stocks.
- Keep production, businesses, wages and household consumption accountable; no phantom factories or infinite free food.
- Introduce local storage capacity, maintenance demand, shortages, worker specialization, construction priority and district-level supply signals.
- Give planners/observers a readable explanation when a city cannot grow.

### 5 — PEOPLE, BIOLOGY & ECOLOGICAL HABITATS

- Preserve humans of all sexes, children, family identities, individual routes and ability to follow/inspect any visible human. Do not collapse all people to a single central spawn.
- Increase biological richness with persistently differentiated species, anatomy, genetics, reproduction and real ecological niches; a catalogue item is not a living organism.
- Terrestrial animals follow traversable habitat and territory. Fish inhabit water. Birds fly via habitat-aware rules. Water crossings require swimming capability, plausible flying, boats or built routes.
- Purposeful movements: homes ↔ workplaces, school, market, field, workshop, transport, trade, migration, family visits.
- Births and deaths remain biologically consequential, not forced counter targets. Make high-growth civilizations possible without silently erasing genealogies or living citizens.

### 6 — TECHNOLOGY, MOBILITY & CIVILIZATION

- Each transport mode requires real infrastructure and suitable terrain: walkers, bicycles, carts, cars, trucks, rail, boats, aircraft and eventually spacecraft.
- Routing must work over the actual physical network. Vehicles have drivers, persistent IDs, destinations, carrying capacity, energy budgets and wear.
- New buildings unlock *behaviors* when possible; do not present mere facades as complete industries.
- Expand civil society through meaningful institutions, culture, education, experimentation, conflict resolution, science and shared knowledge, with actor-linked histories.

### 7 — VISUAL ENGINE & OBSERVABILITY

- Map clarity: immediately distinct ocean, inland water, beach, forest, plains, farms, mountains, urban districts, roads and building footprints.
- Multiscale rendering: planet overview → region → city → street → building → individual. No popping, flickering, overdrawn labels or massive empty city margins.
- Real construction sites should visibly progress, with cranes/scaffolding only if their projects, equipment and workers justify them.
- Click any asset to inspect archetype, creator, contributors, materials consumed, floor count, lot, construction date, function, occupancy and ongoing maintenance.
- Show a city-construction dashboard: active projects, completions per simulated period, kinds/archetypes, workforce, supply, unmet housing, stalled reasons and road connectivity.
- Adaptive performance: worker simulation budgets and renderer LOD may cap work per wall-clock frame, but displayed achievements must reflect actual executed updates.
- Keep the 100000× option distinct from **achieved** simulation speed. Benchmark and truthfully report actual throughput.

### 8 — INTEGRATION, TESTS & RELEASE QUALITY

Read current code and tests before replacing anything. Relevant areas:
`life-worker-v9.js`, `life-society-v9.js`, `life-economy-v15.js`,
`life-emergence-v11.js`, `life-mobility-v15.js`, `life-navigation-v16.js`,
`life-architecture-v18.js`, `v13-art.js`, `v14-planet.js`,
`v12-world.js`, `index.html`, `kosmosscan/tests/`.

Required checks:
1. Run existing V13–V17 regression tests and dedicated V18 construction/style tests.
2. Run deterministic seed reproducibility and save/load compatibility checks, including old V15 saves.
3. Prove materials debited at dispatch and credited at receipt; labor consumes correct local stock.
4. Sample at least five settlement sizes and three terrain distributions. Check build activity per simulated day, variation entropy, stalled builds, citizen agency and framerate.
5. Check every camera zoom, desktop/mobile layout, worker restart, no errors and no visual-only phantom architecture.
6. Ensure the real Render service is connected to branch `kosmosscan-live` before deployment. Do not assume a service name or modify unrelated services.
7. Deploy, verify runtime logs and public URL, then report actual changed files, commits, passed/failed tests and explicit remaining gaps.

### 9 — ACCEPTANCE CRITERIA

- A new settlement with a working founding party and material immediately starts **real** construction.
- Given sufficient population and real input stock, cities produce **measurably more** completed projects than V17 under the same seed and simulated time.
- The building browser exposes 92+ genuinely distinct persistent style choices at launch, with verified variability across categories and cities.
- Built objects are visible from planet view, city view and street zoom, without replacing them with disconnected symbols.
- Existing saves preserve individuals, genealogy, economy and infrastructure.
- Ecological restrictions and route networks remain enforced; workers do not walk over the ocean.
- No fake counters, fabricated statistics, automatic empty-city skylines, invented deliveries or invented construction completion.
- Achieved speed, visual quality and test coverage are measured, not declared.

### 10 — DELIVERY RULE

Implement directly in code, not just as a marketing roadmap. Phase work by verifiable impact: **construction throughput and constraints → typology and rendering → city layout and logistics → population/mobility/ecology → UI observability → tests/deployment**. Report precisely what is shipped versus planned. Do not mark the entire V18 vision complete merely because one visual subsystem was updated.
