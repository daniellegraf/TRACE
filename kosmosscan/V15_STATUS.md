# KOSMOSSCAN V15 — Implementation Status

**Target:** THE WORLD OF CIVILIZATIONS  
**Branch:** `kosmosscan-live`  
**Status:** Active development — first functional industry/economic slice integrated, **not complete V15**.

## Implemented in this development slice

1. **Physical forestry stock:** `life-economy-v15.js` initializes finite, regenerating forest biomass on actual forest-classified terrain cells. Food and timber are separate resources.
2. **Identified forestry labor:** a real organism receives a work order, travels to a specified forest cell, extracts measured wood, carries the load, and delivers to its settlement. Actor IDs and events are recorded.
3. **Asset-backed companies:** completed farms, workshops, factories, and market buildings may support companies. Each company is anchored to a constructed building and, where available, a real founder organism. No company appears solely because time passed.
4. **Manufacturing:** sawmill jobs consume measured wood to create lumber at a 79% material yield. Factories or documented active construction crews can process lumber into building-ready material at an 82% yield. Existing V9 construction consumes the resulting real local `city.stock.material`.
5. **Intercity lumber freight:** V12's real agent-delivery mechanism now supports lumber, not just food and generic material. A dispatched cargo is subtracted at source, physically carried by an actual organism and credited to the destination on arrival; the source company recognizes a sale only after delivery.
6. **Worker exclusivity:** one carrier cannot simultaneously be dispatched to haul lumber and perform forestry work.
7. **Observer/economy UI:** forestry amounts, completed material conversion, firm ID, founder, actual facility and recorded sales are visible under the Economy tab.
8. **Versioned persistence:** `industryState` is part of the world snapshot; old V14 saves initialize this subsystem from their restored geography instead of fabricating past industrial activity.
9. **Performance:** company registration scans only newly completed city assets; industry work and render telemetry are budgeted.

## What this does **not** implement

This is **not the complete V15 specification**. In particular:

- No detailed geophysical/hydrological rebuild (existing V15 visual terrain remains).
- No new trucks, railways, aircraft, ships, roads, or multi-modal vehicle simulation. Lumber uses **existing actual organism-courier freight**, not a pretend truck.
- No mortality, death archive, funeral ceremonies or generational demographic model yet. These require coordinated changes to live-agent scheduling, species counts, family history and all agents' activity filters.
- No comprehensive wages, household buying power, loans, bankruptcy, stores or market equilibrium.
- No new 3D skyscraper generation or fully spatialized metropolis.
- No emergent religions, philosophical institutions or entirely generative language syntax.

## Important accounting semantics

- `forest`: finite raw woodland biomass by actual map cell.
- `city.stock.wood`: raw forest biomass physically delivered by a worker.
- `city.stock.lumber`: sawmill output, measured in lumber units and eligible for freight.
- `city.stock.material`: existing construction inventory; wood-derived amounts are created only after documented conversion.
- `companies[].paid`: accumulated *sales proceeds* for freighted lumber (not validated profit); companies also track selected manufacturing costs.
- `companyOverview`: recent or capped subset, not an exhaustive summary of every company in huge worlds.
- Company identities are durable and associated with completed assets and founder IDs; no company financial assets are added to city physical stocks.

## Validation

Automated test: `node kosmosscan/tests/v15-economy.cjs`. Its deterministic scenario validates actual forestry actors, conservation bounds, distinct raw/intermediate/finished goods, completed freight, employer IDs, reproducibility, and snapshot restoration.

Existing KOSMOSSCAN full CI continues to run the prior biology, society, V14 UI, rendering, long-run and time-warp tests.

**No measured claim of full V15, 100,000 agent stability or 60 FPS is made without corresponding tests.**
