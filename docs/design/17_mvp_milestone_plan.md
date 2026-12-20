# Section 17 — MVP Milestone Plan

**Section owner:** Taha (Phase 1)  
**MVP demonstrator:** Minimum Vertex Cover  
**MVP critical path:** original Phases 1–5  
**Evidence labels:** [REQUIREMENT] / [PROPOSED] / [ASSUMPTION] / [OPEN QUESTION]

---

## 17.1 MVP dependency diagram

``mermaid
flowchart LR
    P1[Original Phase 1\nFoundation and problem specification] --> P2[Original Phase 2\nSemantic Algorithm Representation]
    P2 --> P3[Original Phase 3\nCandidate Generation and Evolution]
    P3 --> P4[Original Phase 4\nVerification and Safe Execution]
    P4 --> P5[Original Phase 5\nEvaluation and Experimentation]
    P5 --> P6[Original Phase 6\nResearch Intelligence\nPOST-MVP]
    P5 --> P7[Original Phase 7\nKnowledge Transfer and Adaptive Search\nPOST-MVP]
    P7 --> P8[Original Phase 8\nPublication and Advanced Research\nPOST-MVP]
