# Whole-App Architecture Sketches

This document sketches how the **Country Explorer** codebase would be structured
under three whole-app architectural styles. It is a thinking aid, not a decision
— the current code is a lightweight feature slice, and these are the shapes it
could grow into.

Micro-frontends are deliberately excluded: composing independently deployed apps
at runtime is overkill for a single-team, single-feature application.

In every sketch:

- `*.spec.ts` unit tests stay **co-located** beside the file they cover.
- Playwright e2e specs stay in the top-level `e2e/` directory, unchanged.
- `src/main.ts`, `src/index.html`, `src/styles.css`, `src/material-theme.scss`
  stay at `src/` — they are bootstrap, not architecture.

---

## Baseline — the current structure

A single feature folder, internally split into a `data/` layer and loose
presentation components.

```
src/app/
├── app.config.ts                 # root providers
├── app.routes.ts                 # top-level routes
├── app.ts / app.html / app.css   # root component
└── country/
    ├── country.routes.ts
    ├── data/
    │   ├── countries-store.ts     # NgRx SignalStore
    │   ├── country-api.service.ts # HTTP + Zod
    │   ├── country.schema.ts      # Country type + Zod schema
    │   └── country.fixtures.ts    # test fixtures
    ├── country-card/country-card.ts
    ├── country-list-page/country-list-page.ts
    ├── country-detail-page/country-detail-page.ts
    ├── filter-bar/filter-bar.ts
    └── error-panel/error-panel.ts
```

The styles below all start from here. They differ in **how the boundaries are
drawn and which way dependencies are allowed to point**.

---

## Option A — Layered / Nx-style library architecture

### Concept

Code is split by **technical role**, not by domain. Nx names four library
types: `feature` (smart, routed), `ui` (presentational), `data-access` (state +
I/O), and `util` (pure helpers/types) — plus the `app` shell. Dependencies flow
strictly downward, and **features may not depend on other features**.

In a real Nx monorepo each box below is a separately buildable library tagged
`scope:country` + `type:feature` etc., with `@nx/enforce-module-boundaries`
failing the lint on an illegal import. In this single-package repo the same
shape is expressed as folders; boundary enforcement would need a dedicated check
(oxlint has no module-boundary rule today — see _Enforcement_ below).

### Structure

```
src/app/
├── app/                              # the application shell  (type: app)
│   ├── app.ts / app.html / app.css
│   ├── app.config.ts
│   └── app.routes.ts                 # wires in feature routes lazily
│
├── features/                         # smart, routed  (type: feature)
│   └── country/
│       ├── feature-country-list/
│       │   ├── country-list-page.ts
│       │   └── country-list.routes.ts
│       └── feature-country-detail/
│           ├── country-detail-page.ts
│           └── country-detail.routes.ts
│
├── ui/                               # presentational, no store  (type: ui)
│   ├── country/
│   │   ├── country-card/country-card.ts
│   │   └── filter-bar/filter-bar.ts
│   └── shared/
│       └── error-panel/error-panel.ts   # generic — no Country dependency
│
├── data-access/                      # state + I/O  (type: data-access)
│   └── country/
│       ├── countries-store.ts
│       ├── country-api.service.ts
│       └── country.fixtures.ts
│
└── util/                             # pure types/helpers  (type: util)
    └── country/
        └── country.schema.ts         # Country type + Zod schema
```

### Diagram

![Option A — Layered / Nx-style architecture](diagrams/option-a-layered.png)

<details><summary>Mermaid source</summary>

```mermaid
graph TD
  app["app/ (shell)"]

  subgraph FEAT["features/country"]
    fcl["feature-country-list"]
    fcd["feature-country-detail"]
  end

  subgraph UI["ui/"]
    uic["ui/country<br/>country-card · filter-bar"]
    uis["ui/shared<br/>error-panel"]
  end

  da["data-access/country<br/>store · api · fixtures"]
  util["util/country<br/>schema + Country type"]

  app --> fcl
  app --> fcd
  fcl --> uic
  fcl --> uis
  fcl --> da
  fcd --> uic
  fcd --> uis
  fcd --> da
  uic --> util
  da --> util

  classDef appL fill:#e3f2fd,stroke:#1565c0
  classDef featL fill:#e8f5e9,stroke:#2e7d32
  classDef uiL fill:#fff3e0,stroke:#ef6c00
  classDef daL fill:#fce4ec,stroke:#ad1457
  classDef utilL fill:#f3e5f5,stroke:#6a1b9a
  class app appL
  class fcl,fcd featL
  class uic,uis uiL
  class da daL
  class util utilL
```

</details>

### Dependency rules

```
app  ──►  features/*  ──►  ui/*
                      ──►  data-access/*  ──►  util/*
                      ──►  util/*
ui/*  ──►  util/*                      (UI is presentational — never data-access)
util/*  ──►  (nothing)
```

- No `feature → feature` imports — shared logic moves _down_ into `ui`,
  `data-access`, or `util`.
- `ui` takes data via `input()` and emits via `output()`; it never injects the
  store. That is why `country-card` (needs the `Country` type) sits in `ui` but
  imports only from `util`, and `error-panel` (fully generic) sits in
  `ui/shared`.

### File mapping

| Current file                | New location                                   |
| --------------------------- | ---------------------------------------------- |
| `country/country.routes.ts` | split into the two `feature-country-*` folders |
| `country-list-page.ts`      | `features/country/feature-country-list/`       |
| `country-detail-page.ts`    | `features/country/feature-country-detail/`     |
| `country-card.ts`           | `ui/country/country-card/`                     |
| `filter-bar.ts`             | `ui/country/filter-bar/`                       |
| `error-panel.ts`            | `ui/shared/error-panel/`                       |
| `countries-store.ts`        | `data-access/country/`                         |
| `country-api.service.ts`    | `data-access/country/`                         |
| `country.fixtures.ts`       | `data-access/country/`                         |
| `country.schema.ts`         | `util/country/`                                |

### Trade-offs

- **+** Scales cleanly to many features; the layer of any file is obvious.
- **+** `ui` and `util` are trivially reusable and fast to test in isolation.
- **−** For _one_ feature it is mostly empty ceremony — four top-level folders
  to hold a handful of files.
- **−** Real boundary enforcement wants Nx (or a custom lint); folders alone
  rely on discipline.

---

## Option B — Domain-Driven / bounded-context modules

### Concept

Code is split by **business domain**. Each _bounded context_ is a self-contained
vertical slice with its own internal DDD layering: `domain` (pure model and
ubiquitous language), `application` (use cases / orchestration), `infrastructure`
(adapters to the outside world), `presentation` (UI + routes).

This project already does DDD in spirit: **`CONTEXT.md` is a ubiquitous-language
document**, and the Zod schema in `country.schema.ts` is an _anti-corruption
layer_ translating the restcountries.com payload into the internal model.

Honest caveat: the app has exactly **one** domain ("Country"), so a multi-context
architecture is currently degenerate. The structure below shows that one context
fully, plus a `core`/`shared` kernel — and a sketch of where a _second_ context
would slot in, to show the style actually paying off.

### Structure

```
src/app/
├── core/                             # cross-cutting app infrastructure
│   ├── app.config.ts
│   ├── app.routes.ts                 # composes each context's routes
│   └── http/                         # interceptors, base HTTP setup
│
├── shared/                           # shared kernel — generic, domain-agnostic
│   └── ui/
│       └── error-panel/error-panel.ts
│
└── contexts/
    └── country/                      # the Country bounded context
        ├── domain/                   # pure model — no framework, no I/O
        │   └── country.ts            # Country, Region — the ubiquitous language
        ├── application/              # use cases / state orchestration
        │   └── countries-store.ts
        ├── infrastructure/           # adapters to the outside world
        │   ├── country-api.service.ts
        │   └── country.schema.ts     # Zod = anti-corruption layer
        └── presentation/             # UI + routing for this context
            ├── country.routes.ts
            ├── pages/
            │   ├── country-list-page.ts
            │   └── country-detail-page.ts
            └── components/
                ├── country-card.ts
                └── filter-bar.ts

# A second context would sit alongside, fully self-contained:
#   contexts/comparison/   { domain, application, infrastructure, presentation }
# Cross-context references go through published domain types or shared/, never
# by reaching into another context's application/ or infrastructure/.
```

### Diagram

![Option B — DDD / bounded-context architecture](diagrams/option-b-ddd.png)

<details><summary>Mermaid source</summary>

```mermaid
graph TD
  core["core/<br/>app.config · routes · http"]
  shared["shared/<br/>generic UI (error-panel)"]

  subgraph CTX["contexts/country (bounded context)"]
    direction TB
    pres["presentation<br/>pages · components · routes"]
    appl["application<br/>countries-store"]
    infra["infrastructure<br/>api service · Zod (ACL)"]
    dom["domain<br/>Country · Region (ubiquitous language)"]
  end

  ctx2["contexts/comparison<br/>(hypothetical 2nd context — same internal layering)"]

  pres --> appl
  appl --> dom
  infra --> dom
  pres -.-> shared
  pres -.-> core
  appl -. "❌ forbidden" .-> ctx2

  classDef coreL fill:#e3f2fd,stroke:#1565c0
  classDef sharedL fill:#f3e5f5,stroke:#6a1b9a
  classDef presL fill:#fff3e0,stroke:#ef6c00
  classDef applL fill:#e8f5e9,stroke:#2e7d32
  classDef infraL fill:#fce4ec,stroke:#ad1457
  classDef domL fill:#fffde7,stroke:#f9a825
  classDef ghostL fill:#f5f5f5,stroke:#9e9e9e,stroke-dasharray:5 4,color:#616161
  class core coreL
  class shared sharedL
  class pres presL
  class appl applL
  class infra infraL
  class dom domL
  class ctx2 ghostL
```

</details>

> The dashed line between contexts is **forbidden**: no direct cross-context
> imports. Communication goes through published domain types or `shared/`.

### Dependency rules

```
presentation  ──►  application  ──►  domain
infrastructure ─►  domain                       (implements what domain needs)
application   ──►  domain   (+ infrastructure via DI, see Option C)
domain        ──►  (nothing — no Angular, no RxJS, no Zod)
every layer   ──►  shared/, core/
contexts/*    ──✗  contexts/*  (no direct cross-context imports)
```

### File mapping

| Current file             | New location                                        |
| ------------------------ | --------------------------------------------------- |
| `country.schema.ts`      | type → `domain/country.ts`; Zod → `infrastructure/` |
| `countries-store.ts`     | `contexts/country/application/`                     |
| `country-api.service.ts` | `contexts/country/infrastructure/`                  |
| `country.routes.ts`      | `contexts/country/presentation/`                    |
| `country-list-page.ts`   | `contexts/country/presentation/pages/`              |
| `country-detail-page.ts` | `contexts/country/presentation/pages/`              |
| `country-card.ts`        | `contexts/country/presentation/components/`         |
| `filter-bar.ts`          | `contexts/country/presentation/components/`         |
| `error-panel.ts`         | `shared/ui/`                                        |
| `app.config.ts` / routes | `core/`                                             |

> Note: `country.schema.ts` currently fuses two concerns — the `Country` **type**
> (a domain concept) and the **Zod schema** (an infrastructure concern). DDD
> forces them apart: the pure type lands in `domain/`, the validating schema in
> `infrastructure/`.

### Trade-offs

- **+** Each context is a self-contained unit a team can own end to end.
- **+** Aligns the code with `CONTEXT.md` — the language and the folders match.
- **+** `domain/` is pure and framework-free — the fastest, most stable tests.
- **−** With one domain it is heavier than Option A for no payoff _yet_.
- **−** Splitting the type from the schema adds an indirection some find pedantic
  at this scale.

---

## Option C — Hexagonal / Ports-and-Adapters

### Concept

Draw a ring around the **core** (domain + application logic). The core defines
**ports** — interfaces describing what it needs and what it offers — and never
imports anything concrete. **Adapters** on the outside implement those ports:

- **Driving (primary) adapters** call _into_ the core — here, the Angular UI.
- **Driven (secondary) adapters** are called _by_ the core — here, the
  restcountries.com HTTP client.

The core depends only on ports; concrete adapters are bound at a single
**composition root** (`app.config.ts`). Swapping restcountries for a different
data source, or a fake in tests, means binding a different adapter — the core
does not change.

This is the **smallest structural delta** from today's code: `CountriesStore`
already depends on `CountryApiService`. Hexagonal just inserts an interface
between them and inverts the dependency.

### Structure

```
src/app/
├── core/                                 # the hexagon — no Angular HTTP, no Zod
│   └── country/
│       ├── domain/
│       │   └── country.model.ts          # Country entity + invariants
│       ├── ports/
│       │   └── country-repository.port.ts    # interface the core depends on
│       └── application/
│           └── countries-store.ts        # depends ONLY on ports + domain
│
├── adapters/
│   ├── driving/                          # primary — drive the core
│   │   └── web/                          # the Angular UI
│   │       ├── pages/
│   │       │   ├── country-list-page.ts
│   │       │   └── country-detail-page.ts
│   │       ├── components/
│   │       │   ├── country-card.ts
│   │       │   ├── filter-bar.ts
│   │       │   └── error-panel.ts
│   │       └── country.routes.ts
│   │
│   └── driven/                           # secondary — driven by the core
│       ├── restcountries/
│       │   ├── restcountries-country.repository.ts  # implements the port
│       │   └── country.schema.ts                    # Zod mapping at the edge
│       └── in-memory/
│           └── in-memory-country.repository.ts      # fixtures as an adapter
│
└── app/
    ├── app.config.ts                     # composition root — binds ports→adapters
    ├── app.routes.ts
    └── app.ts / app.html / app.css
```

### Diagram

![Option C — Hexagonal / Ports-and-Adapters architecture](diagrams/option-c-hexagonal.png)

<details><summary>Mermaid source</summary>

```mermaid
graph LR
  subgraph DRIVING["adapters/driving (primary)"]
    web["web UI<br/>pages · components · routes"]
  end

  subgraph CORE["core/country (the hexagon)"]
    direction TB
    appl["application<br/>countries-store"]
    ports["ports<br/>CountryRepository"]
    dom["domain<br/>Country model"]
    appl --> ports
    appl --> dom
    ports --> dom
  end

  subgraph DRIVEN["adapters/driven (secondary)"]
    rc["restcountries<br/>HTTP + Zod"]
    mem["in-memory<br/>fixtures-as-adapter"]
  end

  comp["app/<br/>composition root<br/>(binds port → adapter)"]

  web ==> appl
  rc -. implements .-> ports
  mem -. implements .-> ports
  comp --> web
  comp --> rc
  comp -.test only.-> mem

  classDef drivingL fill:#e8f5e9,stroke:#2e7d32
  classDef applL fill:#fff3e0,stroke:#ef6c00
  classDef portsL fill:#fffde7,stroke:#f9a825
  classDef domL fill:#f3e5f5,stroke:#6a1b9a
  classDef drivenL fill:#fce4ec,stroke:#ad1457
  classDef compL fill:#e3f2fd,stroke:#1565c0
  class web drivingL
  class appl applL
  class ports portsL
  class dom domL
  class rc,mem drivenL
  class comp compL
```

</details>

> All arrows into the core point **inward**. The core never names a concrete
> adapter — only `app/` does, at the composition root.

### The port and the composition root

```ts
// core/country/ports/country-repository.port.ts
import { Observable } from 'rxjs';
import { Country } from '../domain/country.model';

/** Abstract class doubles as the DI token and the contract. */
export abstract class CountryRepository {
  abstract fetchAll(): Observable<Country[]>;
}
```

```ts
// core/country/application/countries-store.ts  (excerpt)
withMethods((store) => {
  const repo = inject(CountryRepository); // ← the port, not CountryApiService
  // ...
});
```

```ts
// app/app.config.ts  — the composition root
providers: [
  { provide: CountryRepository, useClass: RestcountriesCountryRepository },
  // tests instead bind:  useClass: InMemoryCountryRepository
];
```

### Dependency rules

```
adapters/driving/*  ──►  core/*            (UI drives the application layer)
adapters/driven/*   ──►  core/ports, core/domain   (implements the port)
core/application    ──►  core/ports, core/domain
core/domain         ──►  (nothing)
core                ──✗  adapters/*        (the core never imports an adapter)
app/                ──►  everything        (composition root only)
```

The one rule that defines the style: **dependencies point inward**. The core
never names a concrete adapter; only `app/` does.

### File mapping

| Current file                | New location                                                                 |
| --------------------------- | ---------------------------------------------------------------------------- |
| `country.schema.ts`         | type → `core/country/domain/country.model.ts`; Zod → driven adapter          |
| `countries-store.ts`        | `core/country/application/` — swap `CountryApiService` → `CountryRepository` |
| `country-api.service.ts`    | `adapters/driven/restcountries/restcountries-country.repository.ts`          |
| `country.fixtures.ts`       | `adapters/driven/in-memory/in-memory-country.repository.ts`                  |
| pages / components / routes | `adapters/driving/web/`                                                      |
| `error-panel.ts`            | `adapters/driving/web/components/`                                           |
| `app.config.ts`             | `app/` — now the composition root binding ports to adapters                  |

### Trade-offs

- **+** The data source is swappable; the in-memory adapter makes the store
  testable with zero HTTP mocking.
- **+** The core has no Angular-HTTP / Zod dependency — maximally portable and
  stable.
- **+** Smallest migration: mostly extract one interface and invert one inject.
- **−** One extra indirection (the port) for what is currently a single API.
- **−** "Driving vs. driven" vocabulary has a learning curve for newcomers.

---

## Side-by-side

| Aspect                    | A — Layered / Nx                   | B — DDD contexts                | C — Hexagonal                                       |
| ------------------------- | ---------------------------------- | ------------------------------- | --------------------------------------------------- |
| Split axis                | technical role                     | business domain                 | inside vs. outside the core                         |
| Top-level folders         | `app ui features data-access util` | `core shared contexts`          | `core adapters app`                                 |
| Best when                 | many features, one team per layer  | several distinct domains        | the data source may change / must be mockable       |
| Dependency enforcement    | Nx `enforce-module-boundaries`     | layered import rules            | "dependencies point inward"                         |
| Migration cost from today | medium (reshuffle all)             | medium–high (split type/schema) | **low** (extract one port)                          |
| Pays off when this app…   | grows to ~5+ features              | grows to ~2+ domains            | grows a 2nd data source or needs adapter-free tests |
| Already half-done here    | the `data/` folder                 | `CONTEXT.md` + Zod ACL          | store→service seam                                  |

## Recommendation

For the **current** one-feature app, none of these is needed — the existing
`country/` + `country/data/` split is the right size, and the realistic next
step is _lighter_ (plain signal services or `httpResource()`), not heavier.

If the app is expected to grow, pick by the **direction** of growth:

- More **features** in the same domain → **Option A**.
- More **domains** → **Option B** (and `CONTEXT.md` already points this way).
- More **data sources**, or a need to test the store without HTTP → **Option C**,
  which is also the cheapest to adopt incrementally — extract the
  `CountryRepository` port first and the rest can follow later.
