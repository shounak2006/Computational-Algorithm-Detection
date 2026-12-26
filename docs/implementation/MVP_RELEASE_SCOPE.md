# PROMETHEUS MVP implementation scope

## Frozen Phase 1 contracts preserved

The initial implementation retains the Phase 1 Minimum Vertex Cover (MVC) problem boundary, the `N-INPUT`, `N-OP`, `N-CONTROL`, `N-INVARIANT`, `N-RETURN` SAG node vocabulary, the `E-DATA`, `E-CONTROL`, `E-INV`, `E-OUTPUT` edge vocabulary, the SAG serialization fields, the four verification states, and a repository-mediated artifact boundary.

## Implemented in this MVP release

- `MOD-A-001`: strict MVC problem input and validation.
- `MOD-A-002` / `MOD-A-003`: typed SAG object and JSON serialization through Pydantic.
- `MOD-A-004`: structural and type consistency checks for the supported MVC SAG subset.
- `MOD-A-005`: restricted mapping from the single supported SAG operation to a trusted internal strategy registry. No semantics-preservation theorem is claimed.
- `MOD-A-006`: synthesis of a bounded MVC heuristic candidate population.
- `MOD-A-007`: parameter mutation and crossover with candidate lineage.
- `MOD-A-008`: PCSM constraint checks on the registered operator/parameter domain. These checks do not prove universal algorithm correctness.
- `MOD-A-009`: per-instance deterministic feasibility checking and optional exact MVC objective bound via Z3.
- `MOD-A-010`: baseline benchmarking and runtime/solution-size records.
- `MOD-A-012` / `MOD-R-*`: SQLite artifact/run storage with SHA-256 integrity metadata and integrity verification on read.
- Operational controls: API key, input bounds, single active discovery run, container non-root user, read-only root filesystem, dropped Linux capabilities and local port binding.

## Not included / must not be claimed complete

- General-purpose natural-language problem understanding.
- Arbitrary algorithm synthesis or arbitrary source-code mutation.
- A formal proof of SAG-to-executable semantic preservation.
- Universal correctness/optimality proofs for discovered algorithms.
- An independently audited hostile-code sandbox; the runtime intentionally executes only internal registered strategies.
- Asynchronous distributed workers, job queues or horizontal scaling.
- System B research literature retrieval/extraction/reasoning/report generation.
- CDAT, DSM and SADC implementation.
- Multi-user identity, roles, tenant isolation, rate limiting and external identity provider.
- Production public-ingress TLS/reverse proxy, central secrets manager, alerting, backup automation or disaster-recovery drills.

The repository's design plan classifies System B, CDAT/DSM/SADC and advanced publication work as post-MVP dependencies. They should be developed as subsequent increments after this constrained MVC MVP has passed functional, empirical and security validation.
