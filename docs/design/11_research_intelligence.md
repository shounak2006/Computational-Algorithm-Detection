# Section 11 — Research Intelligence Design (System B)

**Section owner:** Phase 4 (Person 4)  
**Modules owned:** `MOD-B-001`..`MOD-B-006` (`SYS-B-01`..`SYS-B-06`)  
**Status:** Phase 4 design draft — awaiting review and Person 5 data-model consolidation (`10_data_model.md`)  
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`  
**CODE-ADJACENT: CONTRACT ONLY** for all interface, schema, state-table, and pseudocode definitions. No runnable code, imports, function/class bodies, or scripts are included in this document.

---

## 11.0 Purpose, scope, and non-claims

- `[REQUIREMENT]` This section specifies the architecture, module contracts, external acquisition contracts, normalization and extraction rules, gap taxonomy, hypothesis and experiment proposal contracts, report format, Shared Repository artifact contracts, citation integrity gates, failure handling, and human review boundaries for **System B — Research Intelligence** (`SYS-B-01`..`SYS-B-06`, `MOD-B-001`..`MOD-B-006`).
- `[REQUIREMENT]` System B preserves all frozen Phase 1 contracts ([19_phase1_handoff_freeze.md](19_phase1_handoff_freeze.md)), aligns with [02_system_context_external_interfaces.md](02_system_context_external_interfaces.md) and [03_subsystem_decomposition.md](03_subsystem_decomposition.md), and keeps `MOD-B-001`..`MOD-B-006` IDs frozen without creating unapproved `MOD-B-*` IDs (`ASM-007`).
- `[REQUIREMENT]` **Subfolder-to-module mapping (all 8 `research_intelligence/` subfolders):** No standalone module IDs are added for `citation_manager/`, `explanation_engine/`, or `memory/`; they are internal subcomponents inside the 6 frozen `MOD-B-*` modules:
  - `query_engine/` → `MOD-B-001` (Research Query Engine, `SYS-B-01`)
  - `research_retrieval/` → `MOD-B-002` (Literature Retrieval, `SYS-B-02`)
  - `knowledge_extraction/` → `MOD-B-003` (Knowledge Extraction, `SYS-B-03`)
  - `research_reasoning/` → `MOD-B-004` (Research Reasoning, `SYS-B-04`)
  - `report_generator/` → `MOD-B-005` (Report Generation, `SYS-B-05`), housing internal subcomponents `citation_manager/` (citation verification gate & bibliography builder) and `explanation_engine/` (depth-level rendering engine)
  - `memory/` → internal session-scoped, repository-backed facade inside `MOD-B-006` (System B Repository Adapter, `SYS-B-06`) — **no private persistent database**
- `[REQUIREMENT]` **Strict non-claims and epistemic guardrails:**
  - System B **never** proves, validates, or promotes any System A algorithm candidate's verification state (`Verified` / `Tested` / `Unverified` / `Rejected`). System B outputs are scientific literature context, hypotheses, gap analyses, and experiment proposals only.
  - System B **never** directly mutates System A artifacts, SAG structures, candidate records, verification evidence, or evaluation records.
  - System B **never** fabricates papers, authors, titles, DOIs, patent numbers, publication years, quotes, page numbers, experimental metrics, or findings.
  - Anticipated outcomes in hypotheses, proposals, and reports **must** be tagged `EXPECTED_RESULT` and never written as completed experimental evidence.
  - Patent-related outputs in `investigate_patent_potential` mode **never** constitute legal advice or a claim of patentability (see `OQ-026`, Indian Patents Act §3(k)).
- `[ASSUMPTION]` Original Phase 6 deliverable ("a functioning research assistant") remains post-MVP relative to original Phases 1–5 ([17_mvp_milestone_plan.md](17_mvp_milestone_plan.md) §17.7).

---

## 11.1 System B context & Shared Repository boundary

### 11.1.1 Context and boundary diagram

```mermaid
flowchart TB
    ACT["ACT-001 Researcher /<br/>ACT-002 Operator"] -->|"query + depth + mode"| UI["PROMETHEUS UI"]
    UI --> B001["MOD-B-001 (SYS-B-01)<br/>Research Query Engine<br/>[query_engine/]"]

    subgraph SYSB["System B — Research Intelligence (Architecturally Separate)"]
        B001 -->|"StructuredResearchQuery"| B002["MOD-B-002 (SYS-B-02)<br/>Literature Retrieval<br/>[research_retrieval/]"]
        B002 -->|"NormalizedDocument + Metadata"| B003["MOD-B-003 (SYS-B-03)<br/>Knowledge Extraction<br/>[knowledge_extraction/]"]
        B003 -->|"Claims, Methods, Setups, Results"| B004["MOD-B-004 (SYS-B-04)<br/>Research Reasoning<br/>[research_reasoning/]"]
        B004 -->|"Comparisons, Gaps, Hypotheses,<br/>Experiment Proposals"| B005["MOD-B-005 (SYS-B-05)<br/>Report Generation<br/>[report_generator/]"]

        subgraph B005_INT["MOD-B-005 Internal Subcomponents"]
            CIT["citation_manager/<br/>Citation Integrity Gate"]
            EXP["explanation_engine/<br/>Depth-Level Renderer"]
        end
        B005 --- CIT
        B005 --- EXP

        B006["MOD-B-006 (SYS-B-06)<br/>System B Repository Adapter"]
        MEM["memory/<br/>Session-Scoped Facade<br/>(NO private persistent DB)"]
        B006 --- MEM

        B001 --> B006
        B002 --> B006
        B003 --> B006
        B004 --> B006
        B005 --> B006
        CIT -.->|"internal read-only ref check"| B002
        CIT -.->|"internal read-only span check"| B003
    end

    B002 -->|"EXT-004 (untrusted external)"| LIT["External Literature & Patent Sources<br/>OpenAlex / Crossref / Semantic Scholar /<br/>Google Patents / WIPO PATENTSCOPE / IP India"]

    B006 -->|"IF-007 write (System B types only)<br/>IF-008 / IF-012 / IF-017 read-only"| REPO[("EXT-005 Shared Knowledge &<br/>Experiment Repository<br/>MOD-R-001..005")]

    REPO -.->|"Read-only System A context<br/>(problem specs, verification, evaluation)"| B006
    SYSA["System A — Algorithm Discovery Engine<br/>(MOD-A-001..012)"] <-->|"IF-001..IF-017 via MOD-A-012"| REPO

    SYSA -.->|"PROHIBITED direct call"| SYSB
    SYSB -.->|"PROHIBITED direct call /<br/>candidate mutation"| SYSA
```

### 11.1.2 Boundary rules and `memory/` constraint

| Boundary rule | Enforcement mechanism | Evidence label |
|---|---|---|
| No direct System B → System A API call, shared runtime state, private DB access, or hidden queue | `MOD-B-006` is the sole outbound/inbound data boundary; static dependency audit | `[REQUIREMENT]` |
| System B writes **only** System B–owned artifact types (see §11.10) | `MOD-R-004` (`INV-AC-002`) rejects writes targeting System A types | `[REQUIREMENT]` |
| System B reads System A artifacts (`ProblemSpecification`, `VerificationResult`, `EvaluationRecord`) strictly read-only via `IF-008`, `IF-012`, `IF-017` | `MOD-B-006` strips/rejects mutating verbs; `MOD-R-004` enforces `INV-AC-003` | `[REQUIREMENT]` |
| `research_intelligence/memory/` holds **only** ephemeral, session-scoped working context (TTL-bounded in-process cache or handle to `MOD-B-006` reads/writes); **zero** private persistent DB, SQLite/vector store, or file-backed ledger bypassing `MOD-R-001` | Process shutdown discards session state; durable state exists **only** after `IF-007` commit via `MOD-B-006` | `[REQUIREMENT]` |
| External literature/patent content (`EXT-004`) is treated as **untrusted data** (prompt-injection, malformed HTML/PDF, retracted/corrupted records) | `MOD-B-002` isolates raw payloads, enforces strict schema parsing, and strips active content before `MOD-B-003` ingestion | `[REQUIREMENT]` |
| System B does **not** read System A internal operational logs or sandbox `stdout`/`stderr` (`OBS-THR-008` in [15_observability_reproducibility.md](15_observability_reproducibility.md)) | Bounded read allow-list in `MOD-R-004` | `[REQUIREMENT]` |

---

## 11.2 Expanded module contracts (`MOD-B-001`..`MOD-B-006`)

`CODE-ADJACENT: CONTRACT ONLY` — These blocks expand the `EXPANSION REQUIRED` stubs in [04_module_register.md](04_module_register.md) §4.6 without modifying Phase 1–3 files. `MOD-B-001`..`006` remain frozen IDs.

### 11.2.1 `MOD-B-001` — Research Query Engine (`SYS-B-01`, `query_engine/`)

| Field | Content |
|---|---|
| Owning system | System B (`SYS-B-01`) `[REQUIREMENT]` |
| Purpose | Parse a natural-language research query plus separate `depth_level` and `research_mode` selections into a validated `StructuredResearchQuery` `[REQUIREMENT]` |
| Responsibilities | Validate authentication/role (`ASM-002`); separate `depth_level` from `research_mode`; extract topic, core concepts, constraints, inclusion/exclusion terms, optional System A artifact refs (read-only); classify scope and patent-disclaimer triggers; emit retrieval plan hints without calling `EXT-004` `[PROPOSED]` |
| Inputs (typed) | `RawResearchQuery {query_text, depth_level, research_mode, optional_system_a_refs[], time_window?, domain_filters[], language?, requester_id}` `[PROPOSED]` |
| Outputs (typed) | `StructuredResearchQuery {query_id, normalized_topic, concept_terms[], expanded_synonyms[], depth_level, research_mode, retrieval_plan_hints, referenced_artifact_ids[], ambiguity_flags[], disclaimer_flags[], created_at_utc}` `[PROPOSED]` |
| Preconditions | Caller authenticated (`ASM-002`); `depth_level` ∈ §11.3 set; `research_mode` ∈ §11.3 set; `query_text` non-empty `[REQUIREMENT]` |
| Postconditions | `depth_level` and `research_mode` stored as distinct fields; any ambiguous term is flagged in `ambiguity_flags[]` rather than silently guessed; patent mode sets `disclaimer_flags` requiring human review (§11.11.4) `[REQUIREMENT]` |
| Dependencies | `MOD-B-006` (read optional System A context via `IF-008`/`IF-012`/`IF-017`; persist query audit artifact if configured) `[PROPOSED]` |
| Invariants | `INV-RI-001` (`depth_level` and `research_mode` are strictly orthogonal and never collapsed); `INV-RI-002` (no silent domain expansion beyond query scope) `[REQUIREMENT]` |
| Failure modes | `RI-ERR-QUERY-EMPTY`; `RI-ERR-QUERY-INVALID-SETTING` (invalid depth or mode); `RI-ERR-QUERY-AMBIGUOUS`; `RI-ERR-QUERY-UNSAFE` (injection/oversized payload) `[PROPOSED]` |
| Recovery | Reject invalid settings with typed error; surface `ambiguity_flags[]` for user confirmation before retrieval when ambiguity exceeds policy threshold (`OQ-030`) `[PROPOSED]` |
| Verification obligations | Confirm all 3×7 Depth×Mode combinations validate independently; reject missing/merged depth-mode inputs; verify patent mode always attaches `disclaimer_flags` `[PROPOSED]` |
| Traceability | `SYS-B-01`, `MOD-B-001`, `IF-021`, `INV-RI-001`, `INV-RI-002`, `OQ-030` |

### 11.2.2 `MOD-B-002` — Literature Retrieval (`SYS-B-02`, `research_retrieval/`)

| Field | Content |
|---|---|
| Owning system | System B (`SYS-B-02`) `[REQUIREMENT]` |
| Purpose | Retrieve, isolate, normalize, deduplicate, hash, and version scientific literature and patent records from `EXT-004` sources without fabricating records `[REQUIREMENT]` |
| Responsibilities | Execute provider-specific adapters (OpenAlex, Crossref, Semantic Scholar, Google Patents, WIPO PATENTSCOPE, IP India — all `[PROPOSED]`); respect rate limits, pagination, and backoff; record exact retrieval timestamp, provider ID, raw payload hash, and API version; normalize documents & metadata (§11.5); deduplicate records with merge provenance; Quarantine untrusted/corrupt payloads; hand validated `ResearchDocumentArtifact` writes to `MOD-B-006` `[PROPOSED]` |
| Inputs (typed) | `StructuredResearchQuery`; `RetrievalPolicy {enabled_sources[], max_results_per_source, timeout_ms, cache_ttl, license_filter, rate_budget}` (`OQ-007`) `[PROPOSED]` |
| Outputs (typed) | `RetrievalBatch {batch_id, query_id, documents: ResearchDocumentArtifact[], source_status_report[], dedup_merge_log[], errors[]}` `[PROPOSED]` |
| Preconditions | Valid `StructuredResearchQuery`; source adapter enabled in `RetrievalPolicy`; outbound allow-list permits configured `EXT-004` endpoint `[REQUIREMENT]` |
| Postconditions | Every returned document carries `source_id`, `retrieval_timestamp_utc`, `raw_content_hash`, `retrieval_status`, and `provenance_tier`; zero records synthesized to fill empty result sets; failed sources are reported explicitly in `source_status_report[]` `[REQUIREMENT]` |
| Dependencies | `EXT-004` (external sources); `MOD-B-006` (`IF-007` document persistence, `memory/` session cache) `[REQUIREMENT]` |
| Invariants | `INV-RI-003` (zero fabricated citations/metadata); `INV-RI-004` (every external payload carries retrieval timestamp + provider ID + cryptographic digest); `INV-RI-005` (missing metadata stays `null`/`NOT_AVAILABLE`, never guessed) `[REQUIREMENT]` |
| Failure modes | `RI-ERR-SRC-UNAVAILABLE`; `RI-ERR-SRC-RATE-LIMIT`; `RI-ERR-SRC-AUTH`; `RI-ERR-SRC-TIMEOUT`; `RI-ERR-SRC-PARSE`; `RI-ERR-SRC-PAYWALL` (abstract/metadata only); `RI-ERR-SRC-RETRACTED` `[PROPOSED]` |
| Recovery | Exponential backoff with jitter for transient 429/5xx up to policy cap; degrade to metadata/abstract-only (`access_level = METADATA_ONLY`) on paywall; isolate failed provider without aborting healthy providers; surface partial-coverage warnings `[PROPOSED]` |
| Verification obligations | Confirm provider failure yields partial report (not fabricated docs); confirm duplicate DOI/arXiv/patent-number merges preserve all source aliases; confirm `raw_content_hash` verification fails on tampered payload `[PROPOSED]` |
| Traceability | `SYS-B-02`, `MOD-B-002`, `EXT-004`, `IF-022`, `INV-RI-003`..`005`, `OQ-007`, `OQ-027` |

### 11.2.3 `MOD-B-003` — Knowledge Extraction (`SYS-B-03`, `knowledge_extraction/`)

| Field | Content |
|---|---|
| Owning system | System B (`SYS-B-03`) `[REQUIREMENT]` |
| Purpose | Extract structured objectives, methodologies, algorithms, datasets, experimental setups, results, limitations, and future directions with exact `span_ref` anchors and provenance tiers `[REQUIREMENT]` |
| Responsibilities | Segment normalized text into section/paragraph/table spans; extract typed entities and claims; attach exact `span_ref` offsets and `extraction_method` (rule/parser/LLM-assisted); classify `provenance_tier` (`PRIMARY_SOURCE`, `SECONDARY_DESC`, `MODEL_SUMMARY`); flag author-stated limitations vs. unstated details (`NOT_REPORTED`); separate verbatim extracted statements from model paraphrases `[PROPOSED]` |
| Inputs (typed) | `ResearchDocumentArtifact[]` (normalized, hash-verified); `ExtractionSchemaVersion`; `ExtractionPolicy {allow_model_summary, require_span_anchor, confidence_policy}` `[PROPOSED]` |
| Outputs (typed) | `ExtractionBundle {bundle_id, document_id, document_version, claims: ExtractedClaimArtifact[], methods[], algorithms[], datasets[], experimental_setups[], results[], author_limitations[], future_directions[], extraction_warnings[]}` `[PROPOSED]` |
| Preconditions | Source document passed `MOD-B-002` normalization and integrity hash check; `access_level` known (`FULL_TEXT` / `ABSTRACT_ONLY` / `METADATA_ONLY`) `[REQUIREMENT]` |
| Postconditions | Every `PRIMARY_SOURCE` or `SECONDARY_DESC` claim links to a valid `span_ref` inside the hashed document version; `ABSTRACT_ONLY` records never emit fabricated methodology/result details (`NOT_REPORTED`); verbatim quotes are character-exact substrings or omitted `[REQUIREMENT]` |
| Dependencies | `MOD-B-006` (read `ResearchDocumentArtifact`; persist `ExtractedClaimArtifact` via `IF-007`); internal read-only validation call to `citation_manager/` (`MOD-B-005` subcomponent) `[PROPOSED]` |
| Invariants | `INV-RI-005` (`NOT_REPORTED` preserved); `INV-RI-006` (verbatim source statements strictly separated from `MODEL_SUMMARY` interpretations); `INV-RI-007` (no claim persisted as `PRIMARY_SOURCE` without resolvable `span_ref` against hashed source) `[REQUIREMENT]` |
| Failure modes | `RI-ERR-EXT-NO-FULLTEXT`; `RI-ERR-EXT-OCR-LOWCONF`; `RI-ERR-EXT-SPAN-MISMATCH`; `RI-ERR-EXT-SCHEMA`; `RI-ERR-EXT-INJECTION` (prompt-injection detected in source text) `[PROPOSED]` |
| Recovery | Downgrade unsupported claim to `QUARANTINED_UNANCHORED` and exclude from reasoning; tag low-OCR sections `UNRELIABLE_PARSE`; emit `NOT_REPORTED` for absent experimental fields `[PROPOSED]` |
| Verification obligations | Span-offset substring check on 100% of extracted quotes; verify `METADATA_ONLY` doc yields zero invented result claims; verify prompt-injection sentinel strings inside document text cannot alter extraction schema or invoke tools `[PROPOSED]` |
| Traceability | `SYS-B-03`, `MOD-B-003`, `IF-023`, `INV-RI-005`..`007`, `OQ-028` |

### 11.2.4 `MOD-B-004` — Research Reasoning (`SYS-B-04`, `research_reasoning/`)

| Field | Content |
|---|---|
| Owning system | System B (`SYS-B-04`) `[REQUIREMENT]` |
| Purpose | Construct source-grounded methodology comparisons, classify research gaps under the strict 4-category taxonomy, generate falsifiable hypotheses, and prepare experiment proposals aligned with System A pre-registration contracts `[REQUIREMENT]` |
| Responsibilities | Build comparison matrices with `NOT_REPORTED` and `INCOMPATIBLE_CONDITIONS` guards (§11.7); identify and categorize gaps strictly into the 4 gap classes (§11.8); synthesize testable hypotheses with explicit falsification conditions (§11.9); draft `ExperimentProposalArtifact` referencing System A benchmarks/metrics read-only via `IF-012`/`IF-017` without executing or mutating System A; detect internal contradictions across cited sources `[PROPOSED]` |
| Inputs (typed) | `ExtractedClaimArtifact[]`; `StructuredResearchQuery`; optional read-only System A `ProblemSpecification`, `VerificationResult`, `EvaluationRecord` (`IF-008`/`IF-012`/`IF-017`) `[PROPOSED]` |
| Outputs (typed) | `ComparisonMatrix`; `ResearchGapArtifact[]`; `HypothesisArtifact[]`; `ExperimentProposalArtifact[]`; `ContradictionReport[]` `[PROPOSED]` |
| Preconditions | Upstream extraction artifacts carry verified `span_ref` and `provenance_tier`; `QUARANTINED_UNANCHORED` claims excluded from evidence chains `[REQUIREMENT]` |
| Postconditions | Every gap carries exactly one of the 4 taxonomy categories; every hypothesis states at least one explicit falsification condition and `evidence_basis`; every proposed experiment result is tagged `EXPECTED_RESULT`; no output asserts that a gap is "confirmed" or that a System A result is "proven" `[REQUIREMENT]` |
| Dependencies | `MOD-B-006` (read extracted claims & read-only System A records; write gap/hypothesis/proposal artifacts via `IF-007`) `[REQUIREMENT]` |
| Invariants | `INV-RI-008` (4-category gap taxonomy never collapsed); `INV-RI-009` (no `INCOMPATIBLE_CONDITIONS` comparison collapsed into a single ranking); `INV-RI-010` (`EXPECTED_RESULT` strictly separated from observed System A `EvaluationRecord` metrics); `INV-RI-011` (System B reasoning never emits System A verification state transitions) `[REQUIREMENT]` |
| Failure modes | `RI-ERR-RSN-INSUFFICIENT-EVIDENCE`; `RI-ERR-RSN-INCOMPATIBLE-SETUPS`; `RI-ERR-RSN-UNFALSIFIABLE-HYP`; `RI-ERR-RSN-CONFLICTING-SOURCES` `[PROPOSED]` |
| Recovery | Emit explicit `INSUFFICIENT_EVIDENCE` marker rather than speculating; record both sides of source contradictions without silent majority-vote override; reject hypothesis lacking falsification condition back to draft status `[PROPOSED]` |
| Verification obligations | Confirm incompatible datasets/metrics trigger `INCOMPATIBLE_CONDITIONS`; confirm hypotheses without falsification criteria cannot commit as `READY_FOR_REVIEW`; confirm gap category rules enforce evidence threshold per category `[PROPOSED]` |
| Traceability | `SYS-B-04`, `MOD-B-004`, `RC-003`, `IF-024`, `IF-025`, `INV-RI-008`..`011`, `EXP-004`, `OQ-003`, `OQ-029` |

### 11.2.5 `MOD-B-005` — Report Generation (`SYS-B-05`, `report_generator/` + `citation_manager/` + `explanation_engine/`)

| Field | Content |
|---|---|
| Owning system | System B (`SYS-B-05`) `[REQUIREMENT]` |
| Purpose | Assemble source-grounded, citation-verified research reports structured in the fixed 11-section format and rendered for the selected `depth_level` and `research_mode` `[REQUIREMENT]` |
| Responsibilities | `explanation_engine/`: tailor exposition density, mathematical notation depth, and terminology scaffolding to `Beginner` / `Deep Research` / `Expert Research` without altering factual content or provenance tags; `citation_manager/`: run the blocking pre-publication Citation Integrity Gate (§11.11.1), generate bibliography solely from persisted `ResearchDocumentArtifact` records, and flag unresolved citations; `report_generator/`: populate the 11-section structure (§11.9.3), stamp `EXPECTED_RESULT` labels, attach mandatory human-review banners and patent disclaimers, and persist immutable report versions via `MOD-B-006` `[PROPOSED]` |
| Inputs (typed) | `StructuredResearchQuery`; `ComparisonMatrix`; `ResearchGapArtifact[]`; `HypothesisArtifact[]`; `ExperimentProposalArtifact[]`; `ResearchDocumentArtifact[]`; `ExtractedClaimArtifact[]`; optional read-only System A `EvaluationRecord[]` `[PROPOSED]` |
| Outputs (typed) | `ResearchReportArtifact` (draft / `CITATION_VERIFIED` / `BLOCKED_CITATION_ERROR` / `PENDING_HUMAN_REVIEW`); `CitationAuditReport`; `Bibliography` `[PROPOSED]` |
| Preconditions | Upstream artifacts exist with stable IDs and versions in `MOD-R-001` `[REQUIREMENT]` |
| Postconditions | Every in-text citation resolves to a persisted `ResearchDocumentArtifact` version; any failed citation blocks final publication (`BLOCKED_CITATION_ERROR`); all anticipated outcomes carry `EXPECTED_RESULT`; depth adaptation never removes caveats, limitations, or uncertainty labels `[REQUIREMENT]` |
| Dependencies | `MOD-B-006` (read artifacts; write report artifact via `IF-007`) `[REQUIREMENT]` |
| Invariants | `INV-RI-003` (zero fabricated citations); `INV-RI-010` (`EXPECTED_RESULT` mandatory); `INV-RI-012` (changing `depth_level` must never drop uncertainty labels, `NOT_REPORTED` markers, provenance tiers, or human-review warnings) `[REQUIREMENT]` |
| Failure modes | `RI-ERR-CIT-UNRESOLVED`; `RI-ERR-CIT-DOI-MISMATCH`; `RI-ERR-CIT-QUOTE-MISMATCH`; `RI-ERR-RPT-MISSING-SECTION`; `RI-ERR-RPT-UNLABELLED-EXPECTATION` `[PROPOSED]` |
| Recovery | Block export/finalization on any `RI-ERR-CIT-*`; emit explicit `NOT_AVAILABLE_IN_RETRIEVED_CORPUS` or `NOT_APPLICABLE_TO_MODE` placeholder for empty report sections rather than inventing prose; route to human review queue `[PROPOSED]` |
| Verification obligations | Inject synthetic ungrounded citation → confirm gate returns `BLOCKED_CITATION_ERROR`; render identical artifact bundle across all 3 depth levels → confirm identical citation set, provenance tiers, and `EXPECTED_RESULT` tags `[PROPOSED]` |
| Traceability | `SYS-B-05`, `MOD-B-005`, `IF-026`, `INV-RI-003`, `INV-RI-010`, `INV-RI-012`, `OQ-026`, `OQ-031` |

### 11.2.6 `MOD-B-006` — System B Repository Adapter (`SYS-B-06`, + `memory/` facade)

| Field | Content |
|---|---|
| Owning system | System B (`SYS-B-06`) `[REQUIREMENT]` |
| Purpose | Enforce the sole architectural integration boundary between System B and the Shared Knowledge and Experiment Repository (`MOD-R-001`..`005`), and host the session-scoped `memory/` working facade `[REQUIREMENT]` |
| Responsibilities | Translate `MOD-B-001`..`005` persistence requests into `IF-007` (write) and `IF-008` / `IF-012` / `IF-017` (read); verify artifact type is in System B write allow-list before calling `MOD-R-001`; enforce read-only semantics on System A artifacts; attach provenance, schema version, and correlation IDs (`OQ-024`); manage ephemeral session-scoped `memory/` cache with TTL eviction and zero disk/DB persistence outside `MOD-R-001` `[PROPOSED]` |
| Inputs (typed) | `SystemBArtifactWriteRequest` (restricted to §11.10 types); `ArtifactReadRequest` (`IF-008`/`IF-012`/`IF-017`); `SessionCacheOp` (`memory/` scoped by `session_id`) `[PROPOSED]` |
| Outputs (typed) | `ArtifactIdentifier` (with assigned `version`); `ArtifactRecord` (read-only copy); `RepositoryError`; `SessionCacheEntry` `[PROPOSED]` |
| Preconditions | Caller is `MOD-B-001`..`005`; authenticated service identity authorized by `MOD-R-004`; artifact validates against declared schema (`MOD-R-005`) `[REQUIREMENT]` |
| Postconditions | Every persisted write is versioned with provenance in `MOD-R-001`; any attempt to write a System A artifact type is denied and audit-logged; `memory/` retains zero durable state across process restart `[REQUIREMENT]` |
| Dependencies | `MOD-R-001`..`MOD-R-005` (`IF-007`, `IF-008`, `IF-009`, `IF-010`, `IF-012`, `IF-017`) `[REQUIREMENT]` |
| Invariants | `INV-RA-001` (no direct System A call); `INV-RA-002` (write-exclusive ownership per `ASM-004`); `INV-RI-013` (`memory/` contains zero private persistent database or shadow store bypassing `MOD-R-001`) `[REQUIREMENT]` |
| Failure modes | `RI-ERR-REPO-DENIED` (attempted write to System A type); `RI-ERR-REPO-CONFLICT` (`OQ-009`); `RI-ERR-REPO-INTEGRITY` (`MOD-R-005` schema failure); `RI-ERR-REPO-UNAVAILABLE` `[PROPOSED]` |
| Recovery | Fail closed on permission or integrity errors; never silently retry with escalated rights or fall back to local persistent storage in `memory/`; return typed error to caller `[REQUIREMENT]` |
| Verification obligations | Static check confirming zero imports/calls from `research_intelligence/` to System A modules or DB drivers outside `MOD-B-006`; negative test asserting `MOD-B-006` write to `SAGObject`/`VerificationResult` is denied; restart test confirming `memory/` state clears cleanly `[PROPOSED]` |
| Traceability | `SYS-B-06`, `MOD-B-006`, `MOD-R-001`..`005`, `IF-007`, `IF-008`, `IF-012`, `IF-017`, `IF-027`, `INV-RA-001`, `INV-RA-002`, `INV-RI-013`, `ASM-004`, `OQ-009`, `OQ-015`, `OQ-024` |

---

## 11.3 Orthogonal Depth Levels × 7 Research Modes

`[REQUIREMENT]` **Depth level** and **research mode** are independent configuration dimensions (`INV-RI-001`). Changing depth alters explanation granularity and technical rigor; it does **not** change the workflow goal, citation rules, provenance tiers, or `EXPECTED_RESULT` requirements (`INV-RI-012`).

### 11.3.1 Depth Levels (axis 1 — presentation & rigor)

| Depth level | Target audience | Explanation & mathematical rigor | Evidence & source expectations | Invariant guard |
|---|---|---|---|---|
| `Beginner` | Student or domain newcomer | Intuitive framing, glossary terms, minimal notation, step-by-step walkthrough via `explanation_engine/` | Same verified citations & `span_ref` links; fewer parallel comparisons per page | Never hides limitations, `NOT_REPORTED`, or uncertainty `[REQUIREMENT]` |
| `Deep Research` | Practicing researcher / engineer | Full methodology taxonomy, comparative trade-off tables, formal problem definitions, detailed limitation tracking | Comprehensive multi-paper extraction, explicit `INCOMPATIBLE_CONDITIONS` guards | Same citation gate & provenance tiers `[REQUIREMENT]` |
| `Expert Research` | Specialist / reviewer | Formal mathematical formulation, proof-assumption scrutiny, nuanced failure-mode analysis, exact setup parity checks, ablation critique | Exhaustive primary-source cross-checking, contradiction logs, patent claim-element scoping (if applicable) | Same citation gate & non-claim rules `[REQUIREMENT]` |

### 11.3.2 Research Modes (axis 2 — task & output focus)

| Mode identifier | Primary goal | Core System B modules active | Required artifact outputs | Special guard / gate |
|---|---|---|---|---|
| `understand_topic` | Build grounded conceptual overview of a topic | `MOD-B-001` → `002` → `003` → `005` | Documents, claims, overview report (sections inapplicable to experiments marked `NOT_APPLICABLE_TO_MODE`) | Distinguish consensus vs. contested claims `[PROPOSED]` |
| `investigate_existing_research` | Survey published prior work, methods, and benchmarks | `MOD-B-001` → `002` → `003` → `004` → `005` | Documents, claims, structured survey report | Coverage report lists queried/failed `EXT-004` sources `[REQUIREMENT]` |
| `compare_methodologies` | Compare algorithms/methods side-by-side | `MOD-B-001` → `002` → `003` → `004` → `005` | Documents, claims, `ComparisonMatrix`, comparative report | Mandatory `NOT_REPORTED` & `INCOMPATIBLE_CONDITIONS` guards (§11.7) `[REQUIREMENT]` |
| `identify_research_gaps` | Surface open limitations and candidate research questions | `MOD-B-001` → `002` → `003` → `004` → `005` | Documents, claims, `ResearchGapArtifact[]` (strict 4-category), gap report | Never label a system-proposed gap as proven absent `[REQUIREMENT]` |
| `explore_new_approaches` | Synthesize candidate directions and falsifiable hypotheses | `MOD-B-001` → `002` → `003` → `004` → `005` | Gaps, `HypothesisArtifact[]` with falsification conditions, report | No novelty claim without prior-art review; anticipated effects = `EXPECTED_RESULT` `[REQUIREMENT]` |
| `design_technical_implementation` | Draft technical specification & experiment plan (design-only for PROMETHEUS docs) | `MOD-B-001` → `002` → `003` → `004` → `005` (+ read-only System A refs) | `ExperimentProposalArtifact[]`, design report | Must align with System A `MOD-*` boundaries; never auto-execute or mutate System A `[REQUIREMENT]` |
| `investigate_patent_potential` | Retrieve patent literature and highlight technical prior-art overlaps | `MOD-B-001` → `002` (incl. patent adapters) → `003` → `004` → `005` | Patent/paper `ResearchDocumentArtifact[]`, overlap matrix, human-review report | **Mandatory patent-professional review gate**; zero patentability claims; Indian Patents Act §3(k) = `[OPEN QUESTION]` (`OQ-026`) `[REQUIREMENT]` |

---

## 11.4 Literature & patent acquisition contracts (`EXT-004`, `MOD-B-002`)

`[PROPOSED]` All six providers below are **proposed** integrations pending `OQ-007` (API keys, quotas, licensing, terms of service). None are active in the current repository.

### 11.4.1 Source adapter matrix

| Source | Record type | Proposed access mode | Auth / quota status | Content fidelity | Known limitations & failure policy |
|---|---|---|---|---|---|
| **OpenAlex** | Scholarly works, authors, venues, citation graph | REST API (`[PROPOSED]`) | Polite-pool / API key (`OQ-007`) | Metadata, abstracts (inverted index), OA links | Rate limits & missing full text; record `access_level = ABSTRACT_ONLY` / `METADATA_ONLY` when OA text absent `[PROPOSED]` |
| **Crossref** | DOI registry, bibliographic metadata, funders, licenses | REST API (`[PROPOSED]`) | Polite-pool contact header (`OQ-007`) | Canonical DOI metadata; limited abstracts | Sparse abstracts; strong authority for DOI verification inside `citation_manager/` `[PROPOSED]` |
| **Semantic Scholar** | Scholarly papers, citations, references, TLDRs | REST API (`[PROPOSED]`) | API key / rate-limited free tier (`OQ-007`) | Metadata, abstracts, citation context | Provider-generated TLDRs **must** be tagged `MODEL_SUMMARY`, never `PRIMARY_SOURCE` `[REQUIREMENT]` |
| **Google Patents** | Patent publications, claims, abstracts, families, CPC | Public web/dataset export (`[OPEN QUESTION]` ToS) | Unresolved (`OQ-007`, `OQ-027`) | Patent metadata, abstracts, claims (jurisdiction-dependent) | Automated scraping may violate ToS or hit anti-bot gates; fallback to manual import or official datasets if blocked `[OPEN QUESTION]` |
| **WIPO PATENTSCOPE** | International PCT & national patent filings | Portal / authorized API (`[OPEN QUESTION]` licensing) | Unresolved (`OQ-007`, `OQ-027`) | PCT metadata, abstracts, claims, IPC | Access/licensing constraints; multilingual translations require original-language provenance tag `[OPEN QUESTION]` |
| **IP India** | Indian patent applications, grants, status | Official portal / authorized feed (`[OPEN QUESTION]` API availability) | Unresolved (`OQ-007`, `OQ-027`) | Indian filing metadata, specification PDFs (when accessible) | No guaranteed structured API; OCR variance on scanned PDFs → tag `RI-ERR-EXT-OCR-LOWCONF` when quality low `[OPEN QUESTION]` |

### 11.4.2 Rate-limit, caching, and failure policy

`CODE-ADJACENT: CONTRACT ONLY`

- **Per-provider token bucket** (`[PROPOSED]`, concrete values deferred to `OQ-007`): track `requests_remaining`, `retry_after_s`, `circuit_state` (`CLOSED` / `OPEN` / `HALF_OPEN`).
- **Retry rules:** retry only transient HTTP 429 / 502 / 503 / 504 or network timeout using bounded exponential backoff with jitter; honor `Retry-After`; **never** retry HTTP 401/403 (auth/ToS) or 404 (not found).
- **Caching:** session-scoped response cache lives in `memory/` (`MOD-B-006`); durable cached documents/metadata live **only** as versioned `ResearchDocumentArtifact` records in `MOD-R-001`.
- **CAPTCHA / anti-bot / auth block rule:** if any provider returns a CAPTCHA, anti-bot gate, or access block, **halt adapter immediately**, record `RI-ERR-SRC-UNAVAILABLE` / `RI-ERR-SRC-AUTH`, and surface manual-upload fallback to `ACT-001` — never bypass access controls `[REQUIREMENT]`.
- **Partial success semantics:** a `RetrievalBatch` succeeds partially (`status = PARTIAL_SUCCESS`) when ≥1 enabled source responds and ≥1 fails; `source_status_report[]` **must** list every attempted source with status, timestamp, and reason so downstream comparisons disclose blind spots `[REQUIREMENT]`.

---

## 11.5 Document normalization, deduplication, and metadata extraction

### 11.5.1 Normalization pipeline (`MOD-B-002`)

1. **Quarantine & hash raw payload:** compute cryptographic digest (`raw_content_hash`, e.g. SHA-256 — algorithm finalized in `OQ-024`/Section 15) over unmodified retrieved bytes plus `retrieval_timestamp_utc` and `source_id`. `[REQUIREMENT]`
2. **Format extraction & sanitization:** convert PDF / HTML / XML / JSON to structured UTF-8 blocks (`section_id`, `page_num?`, `char_start`, `char_end`, `block_type` ∈ `{heading, paragraph, table, equation, caption, claim_item, reference_entry}`). Strip active scripts, hidden text, and markup instructions. `[PROPOSED]`
3. **Compute `normalized_content_hash`:** hash canonicalized text separately from `raw_content_hash` so parser upgrades produce a new version without losing raw-source linkage. `[PROPOSED]`
4. **Access & integrity flags:** record `access_level` ∈ `{FULL_TEXT, ABSTRACT_ONLY, METADATA_ONLY}`, `retraction_status` ∈ `{ACTIVE, RETRACTED, EXPRESSION_OF_CONCERN, UNKNOWN}`, `language_code`, and `parse_quality` ∈ `{CLEAN, PARTIAL, OCR_NOISY, FAILED}`. `[PROPOSED]`

### 11.5.2 Deduplication rules (`MOD-B-002`)

| Priority | Match key | Merge action | Conflict rule |
|---|---|---|---|
| 1 | Exact canonical DOI (case-insensitive, normalized URL prefix stripped) | Merge into single logical `document_id`; retain all `source_aliases[]` | Prefer Crossref/publisher metadata for bibliographic fields; keep conflicting raw values in `field_conflicts[]` `[PROPOSED]` |
| 2 | Exact patent publication identifier (`jurisdiction + doc_number + kind_code`) | Merge across patent providers; keep distinct kind codes (e.g., application vs. grant) linked via `patent_family_id`, **not** collapsed | Never merge distinct legal stages into one text body `[REQUIREMENT]` |
| 3 | Exact arXiv / OpenAlex / Semantic Scholar ID cross-link | Merge preprint ↔ preprint versions; link preprint ↔ published DOI via `related_version_of` | Keep preprint and peer-reviewed versions as separate `version` records (`MOD-R-002`) `[PROPOSED]` |
| 4 | Fuzzy title + first author + year similarity | Flag as `POSSIBLE_DUPLICATE` only — **do not auto-merge** | Require deterministic check or human confirmation to avoid false merges `[REQUIREMENT]` |

### 11.5.3 Metadata extraction fields & missing-value rule

- Required metadata fields (missing values **must** be `null` or `NOT_AVAILABLE`, never inferred): `document_id`, `document_version`, `doc_kind` (`SCHOLARLY_PAPER` | `PREPRINT` | `PATENT_FILING` | `DATASET_DESC` | `TECHNICAL_REPORT`), `title`, `authors_or_inventors[]`, `publication_year`, `venue_or_jurisdiction`, `identifiers` (`doi`, `arxiv_id`, `openalex_id`, `s2_id`, `patent_pub_no`, `cpc_ipc[]`), `abstract_text?`, `license?`, `retraction_status`, `source_id`, `source_url?`, `retrieval_timestamp_utc`, `raw_content_hash`, `normalized_content_hash`, `access_level`, `parse_quality`, `source_aliases[]`, `field_conflicts[]`. `[PROPOSED]`

---

## 11.6 Structured extraction contracts & provenance tiers (`MOD-B-003`)

### 11.6.1 Mandatory provenance tiers

| Tier label | Definition | Permitted use | Verification rule |
|---|---|---|---|
| `PRIMARY_SOURCE` | Statement, metric, algorithm, equation, dataset, or limitation extracted directly from the original retrieved document (full text or author-supplied abstract) | Direct citation, factual comparison cell, gap Category 1 & 2 evidence | **Must** carry exact `span_ref` resolving inside `normalized_content_hash` `[REQUIREMENT]` |
| `SECONDARY_DESC` | Description of Work X reported inside another retrieved Work Y (e.g., survey paper or related-work section summarizing X) | Context only; labeled "as described in [Y]" — **cannot** substitute for reading X when X is accessible | **Must** carry `span_ref` in Y **plus** `secondary_target_ref` naming X; flagged `NEEDS_PRIMARY_CHECK` `[REQUIREMENT]` |
| `MODEL_SUMMARY` | System B paraphrase, synthesis, TLDR, cross-paper interpretation, or external provider-generated summary (e.g., Semantic Scholar TLDR) | Navigation, exposition (`explanation_engine/`), hypothesis framing | **Never** cited as original author quote or `PRIMARY_SOURCE` evidence; visually distinguished in reports `[REQUIREMENT]` |

### 11.6.2 Extraction record facets

| Extraction facet | Required fields (all `[PROPOSED]` unless marked) | Missing-value handling |
|---|---|---|
| **Objective** | `statement`, `problem_domain`, `formal_target?`, `span_ref`, `provenance_tier` | `NOT_REPORTED` if omitted |
| **Methodology / Algorithm** | `method_name`, `algorithm_family?`, `high_level_steps[]`, `assumptions[]`, `complexity_stated?`, `span_ref`, `provenance_tier` | `NOT_REPORTED` if omitted; never infer Big-O |
| **Dataset / Benchmark** | `dataset_name`, `version_or_split?`, `size_or_scale?`, `synthetic_or_real?`, `span_ref`, `provenance_tier` | `NOT_REPORTED` if omitted |
| **Experimental Setup** | `hardware_env?`, `software_stack?`, `baselines[]`, `hyperparams_or_budgets?`, `seeds_or_repeats?`, `span_ref`, `provenance_tier` | `NOT_REPORTED` if omitted |
| **Results** | `metric_name`, `metric_value_raw`, `unit?`, `direction?`, `dataset_ref?`, `uncertainty_stated?`, `condition_summary`, `span_ref`, `provenance_tier` | Exact literal string preserved; `NOT_REPORTED` if missing; never convert units without explicit formula |
| **Author-Stated Limitation** | `limitation_text`, `scope_affected`, `span_ref`, `provenance_tier` | Maps exclusively to Gap Category 1 (§11.8) `[REQUIREMENT]` |
| **Future Directions** | `direction_text`, `span_ref`, `provenance_tier` | Tagged as author suggestion, not verified gap `[REQUIREMENT]` |

`span_ref` format (`CODE-ADJACENT: CONTRACT ONLY`): `{document_id, document_version, normalized_content_hash, section_id, page_num?, char_start, char_end, verbatim_sha256}`. `[PROPOSED]`

---

## 11.7 Source-grounded comparison matrix (`MOD-B-004`)

`[REQUIREMENT]` Comparisons across methods/papers must never silently equalize incompatible experimental conditions or fabricate missing cells.

| Column / rule | Semantics | Guard behavior |
|---|---|---|
| Row key | `(document_id, document_version, method_name)` | Every cell traces back to one `ExtractedClaimArtifact` + `span_ref` `[REQUIREMENT]` |
| Standard dimensions | Problem formulation, assumptions, algorithmic paradigm, stated complexity, dataset/split, baselines, resource budget, hardware env, metric definition, reported result, author-stated limitations | Any absent dimension renders `NOT_REPORTED` (never `0`, `-`, or inferred value) `[REQUIREMENT]` |
| Parity check across rows | Compare dataset hash/split, metric definition, unit, hardware/budget class, and exactness vs. heuristic nature | If any pair differs on a validity-critical axis, cell comparison badge is set to **`INCOMPATIBLE_CONDITIONS`** with explicit reason list (`DATASET_MISMATCH`, `METRIC_DEF_MISMATCH`, `BUDGET_MISMATCH`, `HARDWARE_MISMATCH`, `SPLIT_MISMATCH`, `EXACT_VS_HEURISTIC`) `[REQUIREMENT]` |
| Ranking prohibition | Do **not** compute aggregate leaderboard rank across rows marked `INCOMPATIBLE_CONDITIONS` or containing `NOT_REPORTED` on the primary metric | Render qualitative side-by-side matrix + comparability warning `[REQUIREMENT]` |
| System A overlay (optional) | Read-only `EvaluationRecord` rows imported via `IF-017` carry `origin = SYSTEM_A_OBSERVED` and exact `environment_ref` | Keep visually separated from literature rows (`origin = LITERATURE_REPORTED`); never rank across unpinned environments (`ASM-010`, `ASM-013`) `[REQUIREMENT]` |

---

## 11.8 Strict 4-Category Research-Gap Taxonomy (`MOD-B-004`)

`[REQUIREMENT]` Every `ResearchGapArtifact` **must** carry exactly one category from the four-category taxonomy below (`INV-RI-008`). Categories are **not** interchangeable and **cannot** be promoted upward without meeting the stated evidence condition.

| Category code | Exact category name | Minimum required evidence | Permitted wording | Prohibited wording |
|---|---|---|---|---|
| `GAP-CAT-1` | **Author-stated limitation** | ≥1 `PRIMARY_SOURCE` extracted limitation with exact `span_ref` | "Authors of [ID] state that…" | "The entire field fails to…" |
| `GAP-CAT-2` | **Cross-paper observed limitation** | ≥2 distinct `PRIMARY_SOURCE` papers exhibiting the same limitation or missing evaluation/condition under comparable scope, each with `span_ref` | "Across the N retrieved papers ([IDs]), X is consistently limited/unreported…" | "No published paper anywhere addresses X" (corpus is finite) |
| `GAP-CAT-3` | **System-proposed possible gap** | Structured reasoning over ≥1 extracted claim/matrix showing an untested combination, unexamined assumption, or absent bridge; explicitly marked `MODEL_SUMMARY` inference | "A possible gap suggested by comparing [IDs] is…" | "This is a confirmed/proven research gap" |
| `GAP-CAT-4` | **Not-yet-adequately-investigated research question** | Evidence that prior work only partially addresses the question (weak/preliminary/conflicting/incompatible evidence) + explicit statement of missing evidence | "Current retrieved evidence appears insufficient to conclude…" | "This question is unsolved" or "novel contribution confirmed" |

`[PROPOSED]` **Promotion rule:** A `GAP-CAT-3` item becomes `GAP-CAT-2` only after a subsequent verified retrieval retrieves ≥2 `PRIMARY_SOURCE` records directly documenting the limitation; the original artifact version remains immutable (`MOD-R-002`).

---

## 11.9 Hypotheses, experiment proposals, and 11-section report

### 11.9.1 Hypothesis contract (`HypothesisArtifact`, `MOD-B-004`)

- `[REQUIREMENT]` A hypothesis is a **proposed testable proposition**, never an established finding or novelty claim.
- Required contract fields (`CODE-ADJACENT: CONTRACT ONLY`):
  - `hypothesis_id`, `version`, `statement` (concise testable claim)
  - `linked_gap_ids[]` (referencing `ResearchGapArtifact`)
  - `supporting_evidence_refs[]` (`ExtractedClaimArtifact` IDs with `provenance_tier`)
  - `contradicting_evidence_refs[]` (explicitly required — empty list allowed only if none found in retrieved corpus, tagged `NONE_IN_CORPUS`)
  - `assumptions[]` (explicit boundary conditions)
  - `falsification_conditions[]` (**mandatory, non-empty** — observable outcomes that refute the hypothesis)
  - `expected_outcome_tag` (fixed enum `EXPECTED_RESULT` when outcome is projected)
  - `confidence_tag` (§11.11.2)
  - `candidate_target` (`SYSTEM_A_EXP` | `CDAT_EXP_004` | `LITERATURE_FOLLOWUP`)
  - `status` (`DRAFT` | `READY_FOR_REVIEW` | `HUMAN_APPROVED` | `HUMAN_REJECTED` | `SUPERSEDED`)
- `[PROPOSED]` Alignment with `EXP-004` (`RC-003`): CDAT transfer hypotheses authored by System B enter System A solely as read-only repository artifacts reviewed by a human before Section 12 / `EXP-004` pre-registration (`ASM-014`).

### 11.9.2 Experiment proposal contract (`ExperimentProposalArtifact`, `MOD-B-004`)

- `[REQUIREMENT]` System B **proposes** experiments; it never registers, runs, or modifies System A `EXP-*` runs directly.
- Required contract fields (`CODE-ADJACENT: CONTRACT ONLY`):
  - `proposal_id`, `version`, `title`, `linked_hypothesis_ids[]`, `target_exp_ref?` (e.g., `EXP-004` or `NEW_PROPOSAL`)
  - `independent_variables[]`, `dependent_metrics[]` (aligned to `MET-*` catalog in [08_evaluation_benchmarking.md](08_evaluation_benchmarking.md) when targeting System A), `controlled_variables[]`
  - `proposed_baselines[]` (e.g., `BL-001..005` or target-domain baselines for CDAT)
  - `proposed_dataset_criteria` (no fabricated dataset URLs or invented splits)
  - `budget_parity_notes` (aligned to `OQ-023` for System A comparisons)
  - `pre_registration_checklist` (hypotheses, stopping rules, statistical protocol ref `OQ-019`)
  - `acceptance_criteria[]`, `failure_criteria[]`
  - `expected_results[]` (**every entry MUST carry `result_status = EXPECTED_RESULT`**)
  - `threats_to_validity[]`, `required_human_approvals[]`

### 11.9.3 Fixed 11-section report structure (`ResearchReportArtifact`, `MOD-B-005`)

`[REQUIREMENT]` Every generated research report follows the exact 11-section sequence below. Sections without retrieved/applicable content render explicit status markers (`NOT_APPLICABLE_TO_MODE` or `NOT_AVAILABLE_IN_RETRIEVED_CORPUS`), never filler prose.

| # | Section title | Grounding requirement | Special label rule |
|---|---|---|---|
| 1 | **Abstract** | Summarizes scope, query `(depth_level, research_mode)`, corpus coverage, and key gaps/proposals | Any projected outcome marked `EXPECTED_RESULT` |
| 2 | **Introduction** | Problem context, motivation, explicit scope boundaries, non-claims | Patent mode displays mandatory legal disclaimer |
| 3 | **Background** | Core definitions, terminology (depth-scaled via `explanation_engine/`) | Definitions link to `PRIMARY_SOURCE` or marked textbook/consensus |
| 4 | **Related Work** | Source-grounded survey of retrieved works + `ComparisonMatrix` summary | Preserve `PRIMARY_SOURCE` vs. `SECONDARY_DESC`; keep `INCOMPATIBLE_CONDITIONS` explicit |
| 5 | **Methodology** | Retrieval query, sources queried/failed, date window, dedup rules, extraction protocol | Full auditability (`retrieval_batch_id`, `source_status_report`) |
| 6 | **Research Gap** | Structured listing grouped strictly under `GAP-CAT-1`..`GAP-CAT-4` | Category badges mandatory (§11.8) |
| 7 | **Proposed Approach** | Candidate approach linked to gaps & `HypothesisArtifact[]` | Clear `MODEL_SUMMARY` / proposal framing; zero novelty assertions |
| 8 | **Mathematical Formulation** | Formal notation for problem/approach (depth-scaled); marks unproven assumptions | Any unverified step tagged `[ASSUMPTION]` / `[OPEN QUESTION]` |
| 9 | **Experimental Design** | Mirrors `ExperimentProposalArtifact` (baselines, metrics, controls, parity, falsification) | All anticipated outcomes tagged **`EXPECTED_RESULT`** — never past tense as completed |
| 10 | **Expected Limitations** | Retrieval blind spots, paywall/OCR limits, corpus finite scope, validity threats, patent §3(k) caveat if applicable | Never omit even at `Beginner` depth (`INV-RI-012`) |
| 11 | **References** | Generated exclusively by `citation_manager/` from verified `ResearchDocumentArtifact` IDs | Includes persistent IDs (`doi` / `patent_pub_no` / `raw_content_hash`) + `retrieval_timestamp_utc` + `access_level` |

---

## 11.10 Shared Repository Artifact Freeze Table (for Person 5 / `10_data_model.md`)

`CODE-ADJACENT: CONTRACT ONLY` — `[REQUIREMENT]` All artifacts below are **write-exclusive to System B** via `MOD-B-006` (`IF-007`, `INV-AC-002`) and **readable by System A and DSM** via `IF-008` (`INV-AC-003`). Person 5 owns physical schema mapping (e.g., PostgreSQL tables / DDL) in `docs/design/10_data_model.md` and DSM indexing in `docs/design/13_dsm_sadc.md`.

| Artifact contract name | Producing module | Repository owner / mutability | Mandatory core fields | Linkage / DSM retrieval keys |
|---|---|---|---|---|
| **`ResearchDocumentArtifact`** | `MOD-B-002` | System B / versioned immutable snapshot per retrieval (`MOD-R-002`) | `document_id`, `version`, `parent_version?`, `doc_kind`, `title`, `authors_or_inventors[]`, `publication_year`, `venue_or_jurisdiction`, `identifiers{}`, `source_id`, `source_aliases[]`, `retrieval_timestamp_utc`, `raw_content_hash`, `normalized_content_hash`, `access_level`, `retraction_status`, `parse_quality`, `field_conflicts[]`, `schema_id`, `schema_version` | `doc_kind`, `cpc_ipc[]`, `publication_year`, `domain_tags[]`, `identifiers.doi`, `identifiers.patent_pub_no`, `retraction_status` |
| **`ExtractedClaimArtifact`** | `MOD-B-003` | System B / append-only versioned (`MOD-R-002`) | `claim_id`, `version`, `document_id`, `document_version`, `facet_type` (`OBJECTIVE` \| `METHOD` \| `ALGORITHM` \| `DATASET` \| `SETUP` \| `RESULT` \| `AUTHOR_LIMITATION` \| `FUTURE_DIRECTION`), `statement_text`, `structured_payload{}`, `span_ref{}`, `provenance_tier` (`PRIMARY_SOURCE` \| `SECONDARY_DESC` \| `MODEL_SUMMARY`), `extraction_method`, `confidence_tag`, `quarantine_status`, `schema_id`, `schema_version` | `document_id`, `facet_type`, `provenance_tier`, `domain_tags[]`, `method_name`, `metric_name`, `confidence_tag` |
| **`ResearchGapArtifact`** | `MOD-B-004` | System B / versioned (category upgrade emits new version; never overwrites) | `gap_id`, `version`, `parent_version?`, `gap_category` (`GAP-CAT-1` \| `GAP-CAT-2` \| `GAP-CAT-3` \| `GAP-CAT-4`), `title`, `description`, `scope_constraints`, `supporting_claim_ids[]`, `supporting_document_ids[]`, `missing_evidence_statement`, `confidence_tag`, `review_status`, `created_by_query_id`, `schema_id`, `schema_version` | `gap_category`, `domain_tags[]`, `review_status`, `confidence_tag`, `linked_problem_ids[]` (read-only ref) |
| **`HypothesisArtifact`** | `MOD-B-004` | System B / versioned | `hypothesis_id`, `version`, `parent_version?`, `statement`, `linked_gap_ids[]`, `supporting_claim_ids[]`, `contradicting_claim_ids[]`, `assumptions[]`, `falsification_conditions[]`, `expected_outcome_tag` (`EXPECTED_RESULT`), `candidate_target`, `confidence_tag`, `review_status`, `schema_id`, `schema_version` | `candidate_target`, `domain_tags[]`, `linked_gap_ids[]`, `review_status`, `confidence_tag` |
| **`ExperimentProposalArtifact`** | `MOD-B-004` | System B / versioned | `proposal_id`, `version`, `parent_version?`, `title`, `linked_hypothesis_ids[]`, `target_exp_ref?`, `independent_variables[]`, `dependent_metrics[]`, `controlled_variables[]`, `proposed_baselines[]`, `proposed_dataset_criteria`, `budget_parity_notes`, `pre_registration_checklist{}`, `acceptance_criteria[]`, `failure_criteria[]`, `expected_results[]` (each tagged `EXPECTED_RESULT`), `threats_to_validity[]`, `required_human_approvals[]`, `review_status`, `schema_id`, `schema_version` | `target_exp_ref`, `linked_hypothesis_ids[]`, `domain_tags[]`, `review_status`, `proposed_baselines[]` |

**Note on auxiliary artifacts (`[PROPOSED]`):** `StructuredResearchQuery` (`MOD-B-001`), `ComparisonMatrix` (`MOD-B-004`), and `ResearchReportArtifact` (`MOD-B-005`) also route through `MOD-B-006` (`IF-007`) with `schema_id`/`schema_version` and immutable version chains for full auditability; their exact table normalization is deferred to Person 5 in `10_data_model.md` (`OQ-032`). **Note on `IF-021..IF-027`:** `[PROPOSED]` internal/boundary interface IDs summarized below:

| Interface ID | Contract name | Provider | Consumer | Status |
|---|---|---|---|---|
| `IF-021` | `ResearchQueryParse` | `MOD-B-001` | UI / System B Orchestrator | `[PROPOSED]` |
| `IF-022` | `LiteratureRetrieve` | `MOD-B-002` | System B Orchestrator | `[PROPOSED]` |
| `IF-023` | `KnowledgeExtract` | `MOD-B-003` | System B Orchestrator | `[PROPOSED]` |
| `IF-024` | `ResearchCompareAndGap` | `MOD-B-004` | System B Orchestrator | `[PROPOSED]` |
| `IF-025` | `HypothesisAndProposalDraft` | `MOD-B-004` | System B Orchestrator | `[PROPOSED]` |
| `IF-026` | `ResearchReportGenerate` | `MOD-B-005` | System B Orchestrator / UI | `[PROPOSED]` |
| `IF-027` | `SystemBArtifactBridge` (wraps `IF-007`/`008`/`012`/`017` + `memory/`) | `MOD-B-006` | `MOD-B-001`..`005` | `[PROPOSED]` |

---

## 11.11 Citation integrity gate, confidence, failure handling, and human review

### 11.11.1 Citation integrity gate (`citation_manager/` inside `MOD-B-005`)

`CODE-ADJACENT: CONTRACT ONLY` — Blocking pre-publication check pseudocode (≤15 lines):

```text
FOR EACH citation_ref IN report.in_text_citations:
    doc = repo_read(citation_ref.document_id, citation_ref.document_version)
    IF doc IS MISSING OR doc.raw_content_hash != citation_ref.expected_hash:
        FAIL("RI-ERR-CIT-UNRESOLVED", citation_ref)
    IF citation_ref.doi PRESENT AND doc.identifiers.doi != citation_ref.doi:
        FAIL("RI-ERR-CIT-DOI-MISMATCH", citation_ref)
    IF citation_ref.is_verbatim_quote:
        IF NOT exact_substring_match(citation_ref.quote, doc, citation_ref.span_ref):
            FAIL("RI-ERR-CIT-QUOTE-MISMATCH", citation_ref)
    IF doc.retraction_status IN {RETRACTED, EXPRESSION_OF_CONCERN}:
        ATTACH_WARNING("RETRACTED_OR_FLAGGED_SOURCE", citation_ref)
IF ANY FAIL: SET report.status = "BLOCKED_CITATION_ERROR"; HALT_EXPORT()
ELSE: BUILD bibliography ONLY FROM verified doc records; SET "CITATION_VERIFIED"
```

- `[REQUIREMENT]` Unverified, mismatched, or model-invented citations **block** finalization (`BLOCKED_CITATION_ERROR`).
- `[REQUIREMENT]` Retracted sources are never silently cited as valid support; if retained for historical context, they carry an explicit `RETRACTED` warning badge.

### 11.11.2 Qualitative confidence & uncertainty tags

`[PROPOSED]` System B **avoids** arbitrary numeric confidence percentages (e.g., "87% confident") unless empirically calibrated (`OQ-028`). All claims, gaps, and hypotheses use qualitative tags:

| Confidence tag | Operational definition |
|---|---|
| `HIGH_GROUNDED` | Direct `PRIMARY_SOURCE` full-text evidence with exact `span_ref`, clean parse, and corroborated metadata (or ≥2 independent consistent primary sources for cross-paper items) |
| `MODERATE_GROUNDED` | Direct `PRIMARY_SOURCE` evidence limited to single source, `ABSTRACT_ONLY` scope, or minor non-critical setup gaps |
| `LOW_LIMITED` | `SECONDARY_DESC`, noisy OCR (`OCR_NOISY`), conflicting retrieved sources, or `GAP-CAT-3` inference |
| `INSUFFICIENT_EVIDENCE` | Retrieved corpus lacks required data to evaluate the statement or comparison; cannot support affirmative claims |

### 11.11.3 Failure taxonomy & recovery matrix

| Failure code prefix | Examples | System behavior | Prohibited action |
|---|---|---|---|
| `RI-ERR-QUERY-*` | Empty query, invalid depth/mode, ambiguous scope | Reject or pause for user clarification | Silently defaulting mode/depth |
| `RI-ERR-SRC-*` | Timeout, 429 rate limit, 401/403 auth/ToS, CAPTCHA, paywall, retracted doc | Backoff transient only; partial report with `source_status_report[]`; manual import fallback | Bypassing CAPTCHA/paywall or inventing substitute papers |
| `RI-ERR-EXT-*` | Missing full text, low OCR confidence, span mismatch, prompt injection | Quarantine unanchored claims; emit `NOT_REPORTED`; preserve raw hash | Treating unanchored output as `PRIMARY_SOURCE` |
| `RI-ERR-RSN-*` | Incompatible setups, insufficient evidence, unfalsifiable hypothesis, source contradiction | Badge `INCOMPATIBLE_CONDITIONS` / `INSUFFICIENT_EVIDENCE`; list conflicting sources | Silent averaging, ranking, or forced consensus |
| `RI-ERR-CIT-*` | Unresolved ID, DOI mismatch, quote mismatch | Hard block (`BLOCKED_CITATION_ERROR`) | Exporting draft with broken/fabricated references |
| `RI-ERR-REPO-*` | Denied write to System A type, version conflict (`OQ-009`), hash/schema failure | Fail closed; audit-log; return typed error | Falling back to private persistent store inside `memory/` |

### 11.11.4 Mandatory human review boundaries

| Trigger | Required human reviewer | Gate effect |
|---|---|---|
| Promoting `HypothesisArtifact` or `ExperimentProposalArtifact` into System A experiment queue (including `EXP-004`) | `ACT-001` Researcher / domain PI | Artifact stays `READY_FOR_REVIEW` until explicit `HUMAN_APPROVED` (`ASM-014` pre-registration) `[REQUIREMENT]` |
| Any output from `investigate_patent_potential` mode, **including Indian Patents Act §3(k) eligibility/exclusion questions** | **Qualified patent attorney / registered IP professional** | System B emits informational prior-art summary only; **zero** patentability/freedom-to-operate claims (`OQ-026`) `[REQUIREMENT]` |
| Any `ResearchGapArtifact` promoted as basis for publication claim of "novel contribution" | `ACT-001` Researcher | Manual prior-art completeness check outside finite retrieved corpus `[REQUIREMENT]` |
| Resolving `POSSIBLE_DUPLICATE` metadata merges or `CONFLICTING_SOURCES` contradictions | `ACT-001` Researcher | No automatic destructive merge or forced resolution `[REQUIREMENT]` |
| Enabling new `EXT-004` provider keys, scraping/export terms, or rate-limit budgets | `ACT-002` Operator | Compliance/ToS verification (`OQ-007`, `OQ-027`) `[REQUIREMENT]` |

---

## 11.12 Open questions, assumptions introduced, and traceability

### Open questions (`OQ-026`+ introduced here; existing OQs referenced)

| ID | Question | Affected module / section | Owner | Status |
|---|---|---|---|---|
| `OQ-026` | **Indian Patents Act §3(k) legal boundary** (carried over from truncated blueprint Section 16): how should `investigate_patent_potential` frame software/mathematical-method/algorithm exclusions under §3(k) without legal interpretation? | `MOD-B-001`, `MOD-B-005` §11.3.2, §11.11.4 | Phase 4 + Legal/IP reviewer | `OPEN` |
| `OQ-027` | **Patent provider access, ToS, and API licensing:** what authorized access path (if any) governs Google Patents, WIPO PATENTSCOPE, and IP India without violating ToS or anti-bot gates? | `MOD-B-002` §11.4.1 | Phase 4 + `ACT-002` | `OPEN` |
| `OQ-028` | **Extraction engine & calibration policy:** should `MOD-B-003` rely on deterministic parsers, LLM-assisted extraction, or hybrid with mandatory `span_ref` verification — and how is extraction recall/precision audited? | `MOD-B-003` §11.6, §11.11.2 | Phase 4 | `OPEN` |
| `OQ-029` | **Exact `INCOMPATIBLE_CONDITIONS` comparison thresholds:** which metadata differences count as fatal vs. advisory warnings per algorithm domain (e.g., graph vs. scheduling)? | `MOD-B-004` §11.7 | Phase 4 + Phase 3 | `OPEN` |
| `OQ-030` | **Query ambiguity clarification policy:** what ambiguity conditions force `MOD-B-001` to pause for user confirmation vs. proceed with flagged assumptions? | `MOD-B-001` §11.2.1 | Phase 4 | `OPEN` |
| `OQ-031` | **Report export formats & redaction policy:** which output formats (Markdown, LaTeX, PDF) are required, and must exported reports embed `citation_audit_report` hashes? | `MOD-B-005` §11.9.3 | Phase 4 | `OPEN` |
| `OQ-032` | **Physical schema mapping for System B artifacts:** how should Person 5 normalize the §11.10 artifact contracts (plus auxiliary query/matrix/report artifacts) into `10_data_model.md` tables and DSM indexes? | `MOD-B-006`, `10_data_model.md`, `13_dsm_sadc.md` | Phase 5 + Phase 4 | `OPEN` |

*Referenced existing OPEN questions:* `OQ-003` (CDAT success criteria), `OQ-007` (literature source API keys & rate limits), `OQ-009` (repository concurrency & conflict policy), `OQ-015` (interface contract versioning), `OQ-024` (canonical ID format & hash/generation scheme).

### Assumptions introduced (`ASM-016`+)

| ID | Assumption | Scope | Status |
|---|---|---|---|
| `ASM-016` | `citation_manager/` and `explanation_engine/` operate as internal subcomponents of `MOD-B-005`, and `memory/` operates as an ephemeral session-scoped facade inside `MOD-B-006`, preserving the 6 frozen `MOD-B-*` IDs | Section 11 (`MOD-B-001`..`006`) | Active |
| `ASM-017` | External literature/patent content retrieved via `EXT-004` may be incomplete, paywalled, retracted, OCR-noisy, or contain adversarial text/prompt-injection attempts and is never trusted without validation | `MOD-B-002`, `MOD-B-003` | Active |
| `ASM-018` | Any qualitative confidence tag assigned by System B (`HIGH_GROUNDED`..`INSUFFICIENT_EVIDENCE`) is heuristic and non-probabilistic unless calibrated separately | `MOD-B-003`..`005` | Active |
| `ASM-019` | Patent-source outputs are strictly informational prior-art aids and cannot substitute for qualified legal/IP review in any jurisdiction | `MOD-B-001`, `MOD-B-005` | Active |

*Referenced existing active assumptions:* `ASM-002` (authentication required), `ASM-004` (write-exclusive ownership), `ASM-007` (stable module IDs), `ASM-010`/`ASM-013` (environment-bound performance measurements), `ASM-014` (pre-registration frozen prior to execution), `ASM-015` (UTC clock sync + causal linkage).

### Traceability

- **Requirements:** `REQ-ARCH-001`, `REQ-EXT-001` (pattern alignment)
- **Research contributions:** `RC-003` (CDAT support — literature/hypothesis feed), `RC-004` (DSM feed via §11.10 artifact contracts)
- **Modules:** `MOD-B-001`, `MOD-B-002`, `MOD-B-003`, `MOD-B-004`, `MOD-B-005`, `MOD-B-006`, `MOD-R-001`..`MOD-R-005`
- **Interfaces:** Existing `IF-007`, `IF-008`, `IF-009`, `IF-010`, `IF-012`, `IF-017`, `EXT-004`, `EXT-005`; proposed `IF-021`..`IF-027`
- **Invariants:** Existing `INV-RA-001`, `INV-RA-002`, `INV-AC-002`, `INV-AC-003`; introduced `INV-RI-001`..`INV-RI-013`
- **Proof obligations (`PO`):** No System A proof obligations discharged by System B (`INV-RI-011`); System B enforces citation/span integrity gates only (`citation_manager/` §11.11.1)
- **Experiments:** `EXP-004` (hypothesis/proposal feed only — remains `BLOCKED` pending Section 12 & `OQ-003`)
- **Decisions:** `DEC-001` (referenced context only; no new `DEC-*` closed by Section 11)
