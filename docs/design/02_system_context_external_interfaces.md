# Section 2 — System Context and External Interfaces

**Section owner:** Taha (Phase 1)  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]

---

## 2.1 System context diagram

``mermaid
flowchart LR
    R[Researcher / Operator] -->|problem spec, queries| UI[PROMETHEUS UI]
    UI --> A[System A\nAlgorithm Discovery Engine]
    UI --> B[System B\nResearch Intelligence]
    A -->|read/write artifacts| REPO[(Shared Knowledge &\nExperiment Repository)]
    B -->|read/write artifacts| REPO
    A --> Z3[Z3 SMT Solver]
    A --> SBX[Execution Sandbox]
    A --> BENCH[Benchmark Environment]
    B --> LIT[Literature Sources\nOpenAlex / Crossref / Semantic Scholar]
    REPO --> A
    REPO --> B
    A -.->|PROHIBITED direct call| B
    B -.->|PROHIBITED direct call| A
