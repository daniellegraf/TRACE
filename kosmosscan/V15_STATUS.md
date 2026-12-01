# KOSMOSSCAN V15 — Living World Alpha

**Target:** THE WORLD OF CIVILIZATIONS  
**Branch:** `kosmosscan-live`  
**Status:** Functional, integrated **V15 alpha**. Substantial systems are running, but it does **not** fully satisfy the 67-chapter V15 vision. No claims of a complete realistic modern civilization.

## Implemented code and causal mechanisms

### Life and generations
- `life-demography-v15.js`: genetically/phenotypically influenced lifespan; actual aging, mortality and historical cause of death; distinct dense **living-agent scheduler** while every ID/brain/genome and historical profile remain inspectable; species/subspecies census and potential real extinction; full persistence and legacy immortality for old V14 saves.
- Actual active transports and forestry jobs are canceled when the real worker dies; lost physical cargo is recorded, never silently delivered.
- Real memorial gatherings need at least one nearby living relative, a constructed community building, and inherited culture where relevant. Ceremonies can consume actual food and are documented against participant IDs.
- `life-households-v15.js`: persistent co-parent, offspring and household relationships, dwelling occupancy, child care and energy gain from finite food; recorded family loss, indexed genealogy and save/restore. Real buildings must exist before a household can move in.

### Economy and markets
- `life-economy-v15.js`: finite forest biomass; identified workers extract and physically deliver wood; actual sawmills consume wood and yield lumber, and factories/construction crews consume lumber to yield construction materials with losses. Real workshops, farms, stores, malls and factories create building-backed companies.
- `life-economy-v12.js`: real identified couriers carry food, construction material and timber between actual cities; source stock is deducted at dispatch and destination credited only on arrival.
- Real farm work yields food from ecological stock and earns labor credits by debiting the city's ledger (zero-sum). Physically built shops/malls buy finite local food inventory against their own credit balances. Workers/parents can make real purchases with their earned credits. Households receive only physically withdrawn food. City, worker and merchant account balances balance together; trade debts may be negative.
- This is still a simple food/wood/material barter-credit economy, **not** realistic general equilibrium, banking, loans, bankruptcy or a complete corporate financial system.

### Cities, architecture, infrastructure
- `life-society-v9.js`: midrise, highrise, retail store and shopping-center project types have actual initiators, labor requirements, material budgets, geographic sites and readiness gates. Higher buildings require sufficient real local population, existing lower-density housing, factories, technology, power and transport; they cannot spawn because a decorative clock level is reached.
- When fully constructed, a tower's persistent floor count determines its household occupancy capacity. High-rise household use requires actual electricity.
- `v13-art.js` and `v14-planet.js` draw visually distinct storey-based urban towers, multi-family buildings and retail frontage from genuine completed assets. These are **2D stylized vector models**, not photorealistic 3D or a new WebGL planet.
- Existing terrain LOD retains its procedural geography and sharpened sea/shore/forest/hill colors; a complete geophysical rebuild remains outstanding.

### Real transport and energy
- `life-mobility-v15.js`: built carts, bicycles, trucks, boats, trains and aircraft as persistent vehicles with real builder IDs, construction materials, maximum freight capacity, speed, wear, named drivers, geographic depot and real active transport jobs.
- Roads must already exist for road vehicles; ports and navigable water must exist for boats; railway and airfield projects need genuine construction work, material and industrial readiness before trains or aircraft are usable.
- Powered trucks/rail/air freight consumes physically produced electricity. `life-economy-v15.js` uses constructed power facilities, actual workers and simulated sunlight to create limited city energy stocks.
- Vehicle drawings, roads, real rail lines and airfields are shown at relevant zooms. No invented freight traffic.
- Spaceflight remains the earlier experimental subsystem, not a fully developed planet-to-planet logistics network.

### Culture and families
- `life-culture-v15.js`: philosophical, cultural, shared-memory and research groups emerge only from repeated real teaching, study, exploration or debate by at least two individuals within a constructed community building. Transmission is conditional on actual encounters; children can inherit cultural exposure without fictitious automatic membership.
- Repeated documented community memorials can develop ritual traditions. Food-backed mutual aid can occur.
- These are constrained, traceable simulations of traditions and belief-like rules, **not evidence of subjective experience or an unrestricted generative religion/language system**.

### User interface
- World overview distinguishes living population, real births, archived deaths, extinctions, manufactured vehicles, founded cultures, households and memorials.
- Inspect deceased family members and individual memories, actual completed construction, household residence, real firm inventory and work credits.
- `v12-world.js` draws distinguishable carts, bicycles, trucks, trains, boats and aircraft and shows completed infrastructure in the same camera as the world.
- Economy/individual/civilization panes display actual manufacturing, enterprise, transportation, housing, cultural founding, and customer events.

## Regression and integration tests

New Node tests (run from repository root):
```bash
node kosmosscan/tests/v15-life-cycle.cjs
node kosmosscan/tests/v15-households.cjs
node kosmosscan/tests/v15-culture.cjs
node kosmosscan/tests/v15-mobility.cjs
node kosmosscan/tests/v15-economy.cjs
node kosmosscan/tests/v15-retail.cjs
```

These verify persistent life IDs after real death, deceased ancestry and memorials, household care and real housing, employer and consumer transactions, double-entry finance, material and food mass conservation, vehicles with actual roads/energy, building-backed companies and cross-city deliveries. The project's GitHub Actions workflow also executes previous V11–V14 biology, UI, determinism and long-run tests.

For the V13 long-run test, the financial conservation identity was **expanded** to include all owners: municipal credit/debt **+ individual worker wallets + company cash**; checking municipalities alone would incorrectly label worker wages as money creation.

A synthetic integrated-worker exercise reached >400 organisms, registered >150 real household structures, and confirmed a forced natural death updated the live scheduler without simulation errors. This is **not** a 30,000- or 100,000-organism stress benchmark; such scale remains unverified.

## Major missing work

- Rigorous long-run 30,000–100,000-agent memory/CPU profiling on modern iPhone + desktop, real browser screenshots and native performance characterization.
- Procedural planetary geography with actual hydrology, persistent geology, climate zones and dynamically changing natural biomes, beyond the existing terrain-based LOD.
- Higher-fidelity coherent city architecture, street-level layouts, shop interiors and true skyline evolution with many real districts. The new towers are functional **alpha objects**.
- Full modern economy: banks, comprehensive firms and corporate supply chains, retail product catalogs, diverse household budgets, employment contracts, lending and bankruptcy, municipal budgets, taxes and price equilibrium.
- Real passenger timetables, passenger fleets, national transit planning, many novel modes, extensive aviation and multi-planet logistics.
- Deep dynamic religion, grammar acquisition, languages and cultural politics with realistic governance.
- Fully generative invention grammar, large biological morphology expansion and validated Darwinian learning outcomes.
- User-facing interactive historical replay and complete proof-preserving causal events for every microaction.
- Fully verified deployment browser operation, anti-freeze interactive camera stress and day-long world persistence.

**Development rule:** no fabricated life biographies, vehicles, buildings, histories, economics or achievements; build features from actual persistent simulation state, measure, validate and disclose limitations.
