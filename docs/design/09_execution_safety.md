# Section 9 — Execution and Safety Design

**Section owner:** Phase 3 (Person 3)  
**Module owned:** `MOD-A-011` — Execution Sandbox (`SYS-A-07`)  
**Status:** Phase 3 design draft — awaiting independent audit and approval  
**Evidence labels:** `[REQUIREMENT]` / `[PROPOSED]` / `[ASSUMPTION]` / `[OPEN QUESTION]` / `[DECISION]`  
**CODE-ADJACENT: CONTRACT ONLY** for all interface and schema definitions. No runnable code, Dockerfiles, sandbox implementations, or security test claims are included in this document.

---

## 9.0 Purpose, scope, and design principles

[REQUIREMENT] `MOD-A-011` (`SYS-A-07`) is the safety-critical controlled-execution boundary of PROMETHEUS. It executes generated algorithmic candidates, baseline algorithms, and verification/evaluation test runs inside bounded, isolated, monitored environments without granting unnecessary privileges.

- **In-scope workloads:** Bounded MVC candidate execution, baseline execution (`BL-001..005`), deterministic feasibility-check runs dispatched by `MOD-A-009` (via `IF-018`), and benchmark runs dispatched by `MOD-A-010` (via `IF-018`).
- **Out-of-scope:** Formal verification and `IF-014` emission (`MOD-A-009`); evaluation orchestration, metric/statistical analysis, and `IF-016` persistence (`MOD-A-010`); System B literature retrieval (`MOD-B-*`); cloud provisioning or production cluster orchestration.
- **Relationship with `MOD-A-009` and `MOD-A-010`:**
  - `MOD-A-009` **decides** verification outcomes and emits `IF-014`; `MOD-A-011` only executes bounded tests and returns raw evidence.
  - `MOD-A-010` **orchestrates** benchmarks and computes metrics; `MOD-A-011` only executes requested runs and returns raw outputs, timings, resource usage, and failure codes.
- **Core design principles:**
  1. **Least privilege / default deny:** No network, no host filesystem write, no ambient secrets, no elevated privileges unless explicitly justified and policy-approved.
  2. **Defense in depth:** Container or process isolation alone is **not** assumed to be a complete security guarantee (`OQ-008`).
  3. **Strict failure separation:** Candidate faults (`EXEC-CAND-*`), execution-control outcomes (`EXEC-CTRL-*`), and infrastructure faults (`EXEC-INFRA-*`) are never collapsed.
  4. **Zero state mutation:** `MOD-A-011` never mutates `SAGObject.verification_state`, never rejects a candidate, and never emits `IF-014`.
  5. **Evidence-first:** Every execution attempt produces a correlated, immutable-ready execution record—even on timeout, crash, cancellation, or cleanup failure.

---

## 9.1 Execution architecture

```mermaid
flowchart TB
    subgraph CALLERS["Authorized System A Callers"]
        A009["MOD-A-009<br/>Verification Engine"]
        A010["MOD-A-010<br/>Evaluation Engine"]
        A005["MOD-A-005<br/>ExecutableReference (IF-006)"]
    end

    subgraph S["SYS-A-07 / MOD-A-011 — Execution & Sandbox"]
        INT["Request Intake & Validator<br/>(IF-018, schema, idempotency, limits)"]
        POL["Policy Selector<br/>(resource, timeout, isolation profile)"]
        SCH["Scheduler & Admission Control<br/>(queue, concurrency, backpressure)"]
        PROV["Environment Allocator<br/>(sandbox provisioning & cleanup)"]
        ART["Artifact & Input Preparer<br/>(read-only mount, digest check)"]
        RUN["Bounded Execution Supervisor<br/>(process tree, hard/soft limits, watchdogs)"]
        COL["Output & Resource Collector<br/>(stdout/stderr caps, RSS, CPU, wall-clock)"]
        FCL["Failure Classifier<br/>(EXEC-CAND / EXEC-CTRL / EXEC-INFRA)"]
        EPK["Evidence Packager<br/>(ExecutionResult + digests + cleanup status)"]
        CLN["Cleanup & Recovery Controller<br/>(teardown, orphan sweep, retries)"]
    end

    subgraph EXT["Isolation & Repository"]
        SBX["EXT-002 Sandbox Runtime<br/>(tech TBD — OQ-008)"]
        A012["MOD-A-012 / MOD-R-001<br/>Artifact & Evidence Store"]
    end

    A009 -->|IF-018 ExecutionDispatch [PROPOSED]| INT
    A010 -->|IF-018 ExecutionDispatch [PROPOSED]| INT
    A005 -->|IF-006 ExecutableReference| ART
    INT --> POL
    POL --> SCH
    SCH --> PROV
    PROV --> ART
    ART --> RUN
    RUN <--> SBX
    RUN --> COL
    COL --> FCL
    FCL --> EPK
    RUN --> CLN
    CLN --> SBX
    CLN --> EPK
    EPK -->|ExecutionResult / IF-019| CALLERS
    EPK -->|artifact/log persistence via MOD-A-012| A012
```

| Component | Owned responsibility | Does NOT own |
|---|---|---|
| Request Intake & Validator | Validate `ExecutionRequest` (`IF-018`), caller auth, correlation IDs, idempotency key | Candidate correctness or benchmark config |
| Policy Selector | Bind approved isolation, resource, timeout, and output profiles | Changing caller-requested metrics |
| Scheduler & Admission Control | Queueing, fairness, resource-aware admission, backpressure, cancellation | Evolutionary search budgeting |
| Environment Allocator | Provision/recycle isolated runtime boundary (`EXT-002`) | Final sandbox tech choice (`OQ-008`) |
| Artifact & Input Preparer | Verify artifact & input content digests (`ArtifactRef`); mount read-only | Modifying candidate code |
| Bounded Execution Supervisor | Launch process tree inside boundary; enforce wall-clock/CPU/memory/FD/proc caps; terminate on violation | Deciding mathematical validity |
| Output & Resource Collector | Capture bounded stdout/stderr, exit code, wall-clock, CPU, peak RSS | Computing `MET-*` aggregates |
| Failure Classifier | Assign exactly one `EXEC-CAND-*` / `EXEC-CTRL-*` / `EXEC-INFRA-*` code | Emitting `IF-014` or rejecting candidates |
| Evidence Packager | Assemble `ExecutionResult` with digests, env fingerprint, cleanup status | Persisting `EvaluationRecord` (`IF-016`) |
| Cleanup & Recovery Controller | Force-kill orphans, delete temp storage, verify teardown, log cleanup failures | Silently deleting audit logs |

---

## 9.2 Execution lifecycle and state model

[PROPOSED] These execution states describe **one execution attempt** inside `MOD-A-011`. They are **completely distinct** from the 4 frozen verification states (`Verified`, `Tested`, `Unverified`, `Rejected`).

To prevent cleanup transitions from overwriting the execution outcome or forming an unbounded `FAILED ↔ CLEANUP_PENDING` cycle, **execution outcome** (`state`) and **cleanup progress** (`cleanup_status`) are modeled orthogonally:

- **`ExecutionStateEnum` (11 execution states, no cleanup states mixed in):**  
  `REQUESTED | VALIDATING | QUEUED | PREPARING | RUNNING | COLLECTING | COMPLETED | FAILED | TIMED_OUT | RESOURCE_EXCEEDED | CANCELLED`
- **`CleanupStatusEnum` (orthogonal teardown dimension):**  
  `NOT_NEEDED | CLEANUP_PENDING | CLEANED | CLEANUP_FAILED`

```mermaid
stateDiagram-v2
    [*] --> REQUESTED : IF-018 received
    REQUESTED --> VALIDATING
    VALIDATING --> QUEUED : Valid request & authorized
    VALIDATING --> FAILED : Schema / auth / digest error (cleanup = NOT_NEEDED)
    QUEUED --> PREPARING : Admitted by scheduler
    QUEUED --> CANCELLED : Cancel while queued (cleanup = NOT_NEEDED)
    PREPARING --> RUNNING : Environment & read-only inputs ready
    PREPARING --> FAILED : Provisioning / retrieval failure (triggers cleanup)
    RUNNING --> COLLECTING : Normal exit
    RUNNING --> TIMED_OUT : Wall-clock or CPU limit reached (triggers cleanup)
    RUNNING --> RESOURCE_EXCEEDED : Mem / proc / disk / output cap hit (triggers cleanup)
    RUNNING --> FAILED : Runtime crash / supervisor fault (triggers cleanup)
    RUNNING --> CANCELLED : Cancel signal delivered (triggers cleanup)
    COLLECTING --> COMPLETED : Outputs & metrics captured (triggers cleanup)
    COMPLETED --> [*]
    FAILED --> [*]
    TIMED_OUT --> [*]
    RESOURCE_EXCEEDED --> [*]
    CANCELLED --> [*]
```

| Rule | Specification `[PROPOSED]` |
|---|---|
| **Terminal execution states** | `COMPLETED`, `FAILED`, `TIMED_OUT`, `RESOURCE_EXCEEDED`, `CANCELLED`. Once reached, `state` is **immutable** and never overwritten by cleanup. |
| **Cleanup lifecycle (orthogonal)** | Whenever an environment was allocated (`PREPARING` or `RUNNING`), teardown begins immediately with `cleanup_status = CLEANUP_PENDING`, then transitions to either `CLEANED` (teardown + orphan sweep verified) or `CLEANUP_FAILED` (`EXEC-INFRA-CLEANUP`, worker slot quarantined, partial evidence retained, async cleanup retry without altering `state`). If no env was allocated, `cleanup_status = NOT_NEEDED`. No unbounded `FAILED ↔ CLEANUP_PENDING` cycle exists. |
| **Illegal transitions** | Direct `REQUESTED → RUNNING` (skips validation); any exit from a terminal state back to `RUNNING` (retry requires a **new** `execution_id` linked via `retry_of_execution_id`); `COMPLETED → TIMED_OUT`; overwriting any terminal `state` with a cleanup status. |
| **Duplicate / idempotency** | Requests sharing `(caller_id, idempotency_key)` return the existing `execution_id` and status without spawning a second run. |
| **Cancellation** | `QUEUED`: immediate removal (`CANCELLED`, `cleanup_status = NOT_NEEDED`). `RUNNING`: deliver graceful stop, wait grace period, then force-kill entire process tree (`CANCELLED`, `cleanup_status = CLEANUP_PENDING → CLEANED \| CLEANUP_FAILED`). |
| **Retry behavior** | Automatic retry **only** for `EXEC-INFRA-*` up to configurable `max_infra_retries` (`[OPEN QUESTION: OQ-021]`). `EXEC-CAND-*` and `EXEC-CTRL-*` are never auto-retried inside `MOD-A-011`. |
| **Verification non-equivalence** | `FAILED`, `TIMED_OUT`, and `RESOURCE_EXCEEDED` **never** automatically transition a candidate to `Rejected` (`INV-EXEC-008`, `OQ-018`). |

---

## 9.3 Execution request contract (`ExecutionRequest`)

`CODE-ADJACENT: CONTRACT ONLY` — `[PROPOSED]`

| Field | Type | Required | Nullability / validation constraints |
|---|---|---|---|
| `contract_version` | `str` | Yes | Non-empty `[OPEN QUESTION: OQ-015]` |
| `request_id` | `str` | Yes | Unique per request |
| `idempotency_key` | `str` | Yes | Scoped per `caller_id` |
| `requesting_module` | `MOD-A-009 \| MOD-A-010` | Yes | Only authorized System A modules |
| `correlation_id` | `str` | Yes | Propagated to logs, traces, and evidence |
| `candidate_genome_id` | `str` | Yes | Must resolve in `MOD-R-001` |
| `executable_ref` | `ArtifactRef` | Yes | Digest verified before launch (`IF-006` provenance) |
| `problem_instance_ref` | `Optional[ArtifactRef]` | Conditional | Required for MVC instance runs; null only for pure smoke/env checks |
| `input_artifact_ref` | `Optional[ArtifactRef]` | Conditional | Required when serialized input payload is separate from instance |
| `execution_mode` | `VERIFICATION_TEST \| BENCHMARK_RUN \| BASELINE_RUN \| SMOKE_CHECK` | Yes | Enum value |
| `resource_policy` | `ResourcePolicy` | Yes | Configurable limits (§9.3.1, §9.5); no universal numerical defaults (`OQ-014`, `OQ-021`) |
| `timeout_policy` | `TimeoutPolicy` | Yes | `{wall_clock_timeout_ms: int, cpu_timeout_ms: int, kill_grace_ms: int}` (`> 0`) |
| `output_policy` | `OutputPolicy` | Yes | `{max_stdout_bytes: int, max_stderr_bytes: int, max_result_bytes: int, capture_mode: BOUNDED_TRUNCATE \| FAIL_ON_EXCEED}` |
| `repro_metadata` | `ReproMetadata` | Yes | `{random_seed: Optional[int], experiment_id: Optional[str], evaluation_id: Optional[str], verification_job_id: Optional[str]}` |
| `isolation_profile_id` | `str` | Yes | Must reference an approved policy profile (`OQ-008`) |

### 9.3.1 `ResourcePolicy` typed schema `[PROPOSED]`

*(No numerical defaults are invented; concrete profile values remain open under `OQ-014` and `OQ-021`.)*

| Field | Type | Unit | Nullability | Limit kind | Meaning & validation constraint |
|---|---|---|---|---|---|
| `max_wall_clock_ms` | `int` | `ms` | Required | Hard | Maximum elapsed wall-clock time; `> 0` (must match `TimeoutPolicy.wall_clock_timeout_ms`) |
| `max_cpu_time_ms` | `int` | `CPU-ms` | Required | Hard | Maximum combined user+sys CPU time; `> 0` |
| `soft_cpu_warning_ms` | `Optional[int]` | `CPU-ms` | Optional | Soft | Optional warning threshold; if present, `0 < soft_cpu_warning_ms <= max_cpu_time_ms` |
| `max_memory_mb` | `int` | `MB` | Required | Hard | Maximum resident memory (RSS); `> 0` |
| `soft_memory_warning_mb` | `Optional[int]` | `MB` | Optional | Soft | Optional warning threshold; if present, `0 < soft_memory_warning_mb <= max_memory_mb` |
| `max_processes` | `int` | count | Required | Hard | Maximum descendant processes (`pids.max`); `>= 1` |
| `max_threads` | `int` | count | Required | Hard | Maximum concurrent threads; `>= 1` |
| `max_open_fds` | `int` | count | Required | Hard | Maximum open file descriptors; `>= 1` |
| `max_temp_disk_bytes` | `int` | `bytes` | Required | Hard | Maximum ephemeral scratch storage; `> 0` |
| `allow_network` | `bool` | bool | Required | Hard | Network egress flag; **must default to `false`** (deny-all) |
| `max_concurrent_runs` | `Optional[int]` | count | Optional | Hard | Optional caller-level concurrency cap override within scheduler max; if present, `>= 1` |

---

## 9.4 Execution environment and isolation

[REQUIREMENT] Docker/container isolation alone must **not** be treated as a complete security guarantee (Section 4.5, `OQ-008`).

### 9.4.1 Default boundary controls (technology-agnostic)

| Control area | Default policy `[PROPOSED]` |
|---|---|
| **Process isolation** | Dedicated PID namespace / isolated process group per run; no visibility into other candidates or host processes |
| **Filesystem isolation** | Read-only root and read-only mounts for candidate artifact & input; single ephemeral scratch path; zero host write paths |
| **Network isolation** | **Denied by default** (no loopback-to-host, no LAN, no internet, no DNS) |
| **Environment variables** | Empty allowlist-only env; strip host secrets, tokens, cloud credentials, and repository keys |
| **Privileges** | Non-root UID/GID, dropped capabilities, no `sudo`/setuid, read-only control interfaces |
| **Temporary storage** | Size-capped, per-run isolated directory wiped during cleanup |
| **Process-tree containment** | Track full descendant tree so termination/timeout kills all children/grandchildren |
| **IPC** | Disabled/private IPC namespace; no shared host sockets or DB endpoints |
| **Artifact transfer** | Digest-verified input staged before launch; bounded output extracted after termination only |

### 9.4.2 Isolation technology comparison (`OQ-008` remains `OPEN`)

| Approach | Isolation strength | Operational complexity | Startup overhead | Key limitation | Status under `OQ-008` |
|---|---|---|---|---|---|
| **OS-level process isolation** (`rlimit`, seccomp, chroot/namespaces) | Low–Moderate (shared kernel, weaker boundary) | Low | Minimal | Kernel/namespace escape risk; weakest against malicious code | Not sufficient alone for untrusted code |
| **Containers** (e.g., Docker + seccomp/AppArmor + resource caps) | Moderate (shared host kernel) | Low–Moderate | Low–Moderate | Shared kernel attack surface; **not** a complete security guarantee | Candidate MVP baseline `[PROPOSED]` |
| **Virtualization / microVMs** (e.g., Firecracker/gVisor-class) | High (separate guest kernel / strong boundary) | High | Moderate | Higher infra/host requirement & maintenance overhead | Candidate stronger tier for high-risk workloads |

[OPEN QUESTION] `OQ-008` — Final sandbox technology selection and formal escape-test criteria remain **OPEN**; this section deliberately does **not** lock a single vendor/runtime.

---

## 9.5 Resource governance

[REQUIREMENT] No universal numerical limits are hardcoded here; all limits are policy-configured placeholders (`[OPEN QUESTION: OQ-014, OQ-021]`).

| Resource | Limit kind | Enforcement mechanism | Violation behavior | Accounting / precision |
|---|---|---|---|---|
| **Wall-clock time** | Hard | External supervisor watchdog | `TIMED_OUT` (`EXEC-CTRL-WALL_TIMEOUT`); kill tree | Monotonic clock (`ms`) |
| **CPU time** | Hard (optional soft warning) | OS/cgroup/runtime CPU quota + timer | `TIMED_OUT` (`EXEC-CTRL-CPU_TIMEOUT`) | User + sys (`CPU-ms`) |
| **Memory (RAM / RSS)** | Hard (+ optional soft) | Memory cgroup / runtime limit | `RESOURCE_EXCEEDED` (`EXEC-CTRL-MEM_LIMIT`) | Peak RSS (`MB`) |
| **Process count** | Hard | PID limit (`pids.max` / `RLIMIT_NPROC`) | `RESOURCE_EXCEEDED` (`EXEC-CTRL-PROC_LIMIT`) | Peak process count |
| **Thread count** | Hard | Runtime/cgroup thread limit | `RESOURCE_EXCEEDED` (`EXEC-CTRL-THREAD_LIMIT`) | Peak thread count |
| **File descriptors** | Hard | `RLIMIT_NOFILE` / runtime cap | `FAILED` or `RESOURCE_EXCEEDED` (`EXEC-CTRL-FD_LIMIT`) | Open FD count |
| **Output size (stdout/stderr/result)** | Hard | Streaming byte counter | Truncate + flag OR abort (`EXEC-CTRL-OUTPUT_LIMIT`) per `OutputPolicy` | Exact byte count |
| **Temp disk usage** | Hard | Quota/size-bounded scratch mount | `RESOURCE_EXCEEDED` (`EXEC-CTRL-DISK_LIMIT`) | Peak bytes written |
| **Network usage** | Hard | Disabled interface / deny-all egress | Block + log (`EXEC-CTRL-NET_DENIED`) | Bytes / blocked attempts |
| **Concurrent executions** | Hard | Scheduler admission control | Backpressure / queue wait / reject with retryable code | Active worker slots |

**Attribution rule:** Distinguish (a) *candidate exhaustion* (within healthy sandbox), (b) *sandbox enforcement failure* (`EXEC-INFRA-ENFORCEMENT`), and (c) *host-level exhaustion* (`EXEC-INFRA-HOST_RESOURCE`). Never blame a candidate for (b) or (c).

---

## 9.6 Execution safety and threat model

[REQUIREMENT] Complete security is **not** claimed. All residual risks below remain explicitly tracked.

| Threat ID | Threat | Preconditions | Potential impact | Mitigation | Detection | Residual risk | Verification evidence required |
|---|---|---|---|---|---|---|---|
| `THR-001` | Malicious generated code | Arbitrary code reaches `MOD-A-011` | Host/data compromise | Least privilege, isolated boundary, deny-all network | Syscall/policy alerts | Kernel/runtime zero-day | Escape-attempt test report |
| `THR-002` | Infinite loops | Non-terminating loop in candidate | Hung worker / wasted budget | Wall-clock & CPU hard watchdogs | Watchdog expiry | Minor kill-latency overrun | Timeout enforcement test |
| `THR-003` | Fork bomb | Unrestricted process spawning | Host PID/CPU exhaustion | Hard PID/process-tree limit | PID cap hit event | Kernel scheduling pressure | Fork-bomb containment test |
| `THR-004` | Memory exhaustion | Unbounded allocation / leak | Worker/host OOM | Hard per-run memory cap; OOM killer scoped to run | OOM event / RSS monitor | Host swap/allocator jitter | Memory-cap test |
| `THR-005` | Disk exhaustion | Large temp writes / log spam | Storage outage | Size-capped ephemeral scratch + output caps | Quota violation | Shared-disk contention | Disk-quota test |
| `THR-006` | Unauthorized filesystem access | Host paths exposed or world-readable | Data leakage / tampering | Read-only mounts; no host writes | Permission-denied audit | Misconfigured bind mount | Mount-audit & access test |
| `THR-007` | Network exfiltration | Outbound network enabled | Data/artifact leak | Network disabled by default | Blocked-egress event | Covert timing channels | Network-isolation test |
| `THR-008` | Privilege escalation | Root runtime or unsafe caps | Full boundary bypass | Non-root, dropped caps, seccomp | Security policy violation | Kernel privilege-esc bug | Priv-drop verification test |
| `THR-009` | Environment/secret leakage | Host env vars inherited | Credential exposure | Empty allowlist-only env | Env snapshot inspection | Side-channel leaks | Env-isolation audit |
| `THR-010` | Process/sandbox escape | Runtime or kernel vulnerability | Host compromise | Strong isolation tier (`OQ-008`), patching | Host IDS / audit logs | Unknown runtime/kernel CVE | External/red-team review |
| `THR-011` | Malformed executable artifact | Corrupted or tampered artifact | Parser/loader crash or exploit | Digest verification + strict pre-launch check | Hash/format mismatch | Loader bugs | Tampered-artifact test |
| `THR-012` | Output flooding | Huge stdout/stderr emission | Log/collector OOM | Streaming byte caps + truncation policy | Output-cap trigger | Log-storage pressure | Output-flood test |
| `THR-013` | Resource contention | Over-subscribed concurrent runs | Timing noise / starvation | Admission control, pinned slots | Queue/CPU contention metrics | Cross-run cache jitter | Concurrency isolation test |
| `THR-014` | Host compromise attempt | Combined multi-vector attack | Loss of platform integrity | Defense-in-depth, host hardening, audit trails | Integrity & anomaly monitoring | Unbounded zero-day risk | Threat-model sign-off |

---

## 9.7 Execution failure taxonomy

[REQUIREMENT] `EXEC-*` codes describe **execution-layer outcomes only**. They do **not** replace or merge with Section 7's `CE-*` or Section 8's `EVAL-*` taxonomies.

| Category | Code | Description | Retry inside `MOD-A-011`? | Auto-reject candidate? | Sec 7 (`CE-*`) mapping | Sec 8 (`EVAL-*`) mapping |
|---|---|---|---|---|---|---|
| **A. Candidate-originated** | `EXEC-CAND-EXCEPTION` | Unhandled runtime exception inside candidate | No | No (caller interprets) | Evidence for `MOD-A-009` review | `EVAL-EXEC-*` |
| **A. Candidate-originated** | `EXEC-CAND-BAD_EXIT` | Non-zero exit code from candidate process | No | No (caller interprets) | Evidence for `MOD-A-009` review | `EVAL-EXEC-*` |
| **A. Candidate-originated** | `EXEC-CAND-INVALID_OUTPUT` | Output violates declared format/schema | No | No (`MOD-A-009` decides) | Potential `CE-CAND-OUT` | `EVAL-CAND-*` |
| **A. Candidate-originated** | `EXEC-CAND-CONTRACT_VIOLATION` | Candidate violated runtime execution contract | No | No (`MOD-A-009` decides) | Caller-assessed | `EVAL-CAND-*` |
| **A. Candidate-originated** | `EXEC-CAND-NONTERM_SUSPECT` | Suspected non-termination (no formal proof) | No | **No** (`OQ-018`) | `CE-CAND-TERM` (`OQ-018`) | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-WALL_TIMEOUT` | Wall-clock limit hit | No | **No** (`OQ-018`) | Not auto-rejection | `EVAL-EXEC-*` (`MET-PRF-005`) |
| **B. Execution-control** | `EXEC-CTRL-CPU_TIMEOUT` | CPU-time limit hit | No | **No** (`OQ-018`) | Not auto-rejection | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-MEM_LIMIT` | Memory cap hit | No | **No** | Not auto-rejection | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-PROC_LIMIT` | Process/fork limit hit | No | **No** | Safety event (caller review) | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-THREAD_LIMIT` | Thread cap hit | No | **No** | Safety event | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-FD_LIMIT` | File descriptor cap hit | No | **No** | Safety event | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-DISK_LIMIT` | Scratch disk quota hit | No | **No** | Safety event | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-OUTPUT_LIMIT` | Stdout/stderr/result cap hit | No | **No** | Safety event | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-NET_DENIED` | Attempted disallowed network access | No | **No** (audit flag) | Safety event (policy review) | `EVAL-EXEC-*` |
| **B. Execution-control** | `EXEC-CTRL-CANCELLED` | Cancelled by caller/operator | No | **No** | N/A | Cancelled run |
| **B. Execution-control** | `EXEC-CTRL-SUPERVISOR_KILL` | Killed by supervisor outside candidate fault | No | **No** | N/A | `EVAL-EXEC-*` / `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-SANDBOX_UNAVAIL` | Sandbox runtime unavailable | **Yes** | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-WORKER_CRASH` | Worker crashed unexpectedly | **Yes** | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-HOST_RESOURCE` | Host-level CPU/RAM/disk exhausted | **Yes** | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-STORAGE` | Artifact/log storage error | **Yes** | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-ARTIFACT_FETCH` | Unable to fetch verified artifact/input | **Yes** | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-PROVISIONING` | Sandbox failed to provision | **Yes** | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-ENFORCEMENT` | Sandbox failed to enforce declared limits | **Yes** (halt untrusted runs) | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |
| **C. Infrastructure** | `EXEC-INFRA-CLEANUP` | Teardown/orphan sweep failed | Alert/retry cleanup | **Never** | `CE-INFRA-SANDBOX` | `EVAL-INFRA-*` |

---

## 9.8 Execution output and evidence model (`ExecutionResult`)

`CODE-ADJACENT: CONTRACT ONLY` — *(Reuses `ArtifactRef` from `07_verification.md` §7.11.0.)*

| Field | Type | Req. | Description |
|---|---|---|---|
| `schema_id` | `str` | Yes | Execution result schema ID |
| `schema_version` | `str` `[OPEN QUESTION: OQ-015]` | Yes | Semantic schema version |
| `execution_id` | `str` | Yes | Unique execution attempt ID |
| `request_id` | `str` | Yes | Originating `ExecutionRequest` ID |
| `correlation_id` | `str` | Yes | Cross-module trace/audit correlation ID |
| `candidate_genome_id` | `str` | Yes | Target candidate SAG `genome_id` |
| `artifact_digest` | `str` | Yes | Content hash of executed artifact |
| `input_digest` | `Optional[str]` | Cond. | Required whenever input/instance provided |
| `environment_fingerprint` | `EnvironmentFingerprint` | Yes | `{os, kernel, arch, runtime_version, image_digest, dependency_lock_hash, isolation_profile_id}` |
| `started_at_utc` | `Optional[str]` | Cond. | ISO-8601 UTC (null if aborted before `RUNNING`) |
| `ended_at_utc` | `Optional[str]` | Cond. | ISO-8601 UTC |
| `terminal_state` | `COMPLETED \| FAILED \| TIMED_OUT \| RESOURCE_EXCEEDED \| CANCELLED` | Yes | Final execution state (§9.2) |
| `exit_status` | `Optional[int]` | Cond. | OS exit code when process exited |
| `stdout_ref` | `Optional[ArtifactRef]` | Opt. | Bounded stdout artifact ref |
| `stderr_ref` | `Optional[ArtifactRef]` | Opt. | Bounded stderr artifact ref |
| `result_artifact_ref` | `Optional[ArtifactRef]` | Cond. | Candidate solution output ref when produced |
| `resource_measurements` | `ResourceMeasurement` | Yes | `{wall_clock_ms, cpu_ms, peak_rss_mb, peak_procs, peak_threads, stdout_bytes, stderr_bytes, temp_disk_bytes, net_blocked_attempts}` |
| `termination_reason` | `str` | Yes | Normal exit / timeout / limit / crash / cancel |
| `failure_code` | `Optional[str]` | Cond. | One `EXEC-*` code (§9.7) when non-normal |
| `cleanup_status` | `NOT_NEEDED \| CLEANUP_PENDING \| CLEANED \| CLEANUP_FAILED` | Yes | Orthogonal teardown verification result (§9.2) |
| `retry_of_execution_id` | `Optional[str]` | Opt. | Link to prior infra-failed attempt |
| `integrity_hash` | `str` | Yes | Digest verified before return/storage |

---

## 9.9 Execution result and interface contracts

`CODE-ADJACENT: CONTRACT ONLY` — **All three interfaces below are `[PROPOSED]`.** Verified `IF-001..017` are already assigned; `IF-018`, `IF-019`, and `IF-020` have zero collisions. **`IF-006`, `IF-011`, `IF-014`, `IF-016`, and `IF-017` are NOT modified or repurposed.**

### IF-018 — `ExecutionDispatch` `[PROPOSED]`

| Field | Content |
|---|---|
| Versioning status | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-011` (Execution Sandbox) |
| Consumers | `MOD-A-009` (Verification tests), `MOD-A-010` (Evaluation/benchmark runs) |
| Direction | Caller (`MOD-A-009` / `MOD-A-010`) → `MOD-A-011` |
| Purpose | Submit a bounded execution request for isolated execution |
| Typed Input | `ExecutionRequest` (§9.3) |
| Typed Output | `{contract_version: str, execution_id: str, accepted: bool, initial_state: QUEUED \| COMPLETED \| FAILED \| TIMED_OUT \| RESOURCE_EXCEEDED \| CANCELLED, rejection_reason: Optional[str], sync_result: Optional[ExecutionResult]}` |
| Execution mode | Asynchronous by default (`accepted = true` returns `initial_state = QUEUED`, polled via `IF-019`; note acceptance ≠ completion). Optional synchronous fast-path may return a terminal state (`COMPLETED \| FAILED \| TIMED_OUT \| RESOURCE_EXCEEDED \| CANCELLED`) with `sync_result` populated inline when policy permits |
| Preconditions | Valid schema, authorized caller, artifact digest matches `ArtifactRef`, approved `isolation_profile_id` |
| Postconditions | Idempotent acceptance registered; `execution_id` queued or immediately executed; audit event emitted |
| Failure behavior | Rejects invalid/unauthorized request without provisioning; infra unavailability returns `EXEC-INFRA-SANDBOX_UNAVAIL` |
| Side effects | Allocates queue slot / sandbox; writes execution audit record via `MOD-A-012` |
| Traceability | `MOD-A-009`, `MOD-A-010`, `MOD-A-011`, `EXT-002`, `OQ-008`, `OQ-015`, `OQ-021` |

### IF-019 — `ExecutionStatusRead` `[PROPOSED]`

| Field | Content |
|---|---|
| Versioning status | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-011` (Execution Sandbox) |
| Consumers | `MOD-A-009`, `MOD-A-010` |
| Direction | Caller → `MOD-A-011` |
| Purpose | Query lifecycle state and retrieve `ExecutionResult` once terminal |
| Typed Input | `{contract_version: str, execution_id: str, caller_id: str}` |
| Typed Output | `{contract_version: str, execution_id: str, correlation_id: str, state: ExecutionStateEnum, cleanup_status: CleanupStatusEnum, result: Optional[ExecutionResult]}` |
| Preconditions | Caller matches originating caller (or privileged operator) |
| Postconditions | Returns current immutable snapshot preserving exact `correlation_id` from the original `ExecutionRequest` even when `result = null` (non-terminal). `state` reflects the true execution outcome (`COMPLETED`/`FAILED`/`TIMED_OUT`/`RESOURCE_EXCEEDED`/`CANCELLED`), never overwritten by `cleanup_status`. `result` populated once terminal |
| Failure behavior | Not found / unauthorized error |
| Side effects | Read audit log only |
| Traceability | `MOD-A-009`, `MOD-A-010`, `MOD-A-011`, `IF-018` |

### IF-020 — `ExecutionCancel` `[PROPOSED]`

| Field | Content |
|---|---|
| Versioning status | `contract_version: str` `[OPEN QUESTION: OQ-015]` |
| Provider / Owner | `MOD-A-011` (Execution Sandbox) |
| Consumers | `MOD-A-009`, `MOD-A-010`, Operator (`ACT-002`) |
| Direction | Caller → `MOD-A-011` |
| Purpose | Request cancellation of a queued or running execution |
| Typed Input | `{contract_version: str, execution_id: str, caller_id: str, reason: str}` |
| Typed Output | `{contract_version: str, execution_id: str, cancel_accepted: bool, resulting_state: ExecutionStateEnum}` |
| Preconditions | Execution exists; caller authorized |
| Postconditions | Queued run removed (`CANCELLED`, `cleanup_status = NOT_NEEDED`). Running process tree terminated (`CANCELLED`, `cleanup_status = CLEANUP_PENDING → CLEANED \| CLEANUP_FAILED`). Repeated cancellation of an already-`CANCELLED` execution is **idempotent** (`cancel_accepted = true`, `resulting_state = CANCELLED`, no duplicate kill) |
| Failure behavior | Already in a different terminal state (`COMPLETED`, `FAILED`, `TIMED_OUT`, `RESOURCE_EXCEEDED`) → `cancel_accepted = false`, `resulting_state` unchanged (no mutation) |
| Side effects | Kill signal + cleanup + audit event |
| Traceability | `MOD-A-011`, `ACT-002`, `IF-018` |

---

## 9.10 Execution scheduling and concurrency

[PROPOSED] No specific queue broker/technology is mandated.
- **Queueing & policies:** FIFO default with configurable priority lanes (e.g., interactive verification tests vs bulk benchmark sweeps) and fairness caps to prevent starvation.
- **Admission control & backpressure:** Admit runs only when worker CPU/RAM/disk capacity satisfies `ResourcePolicy`. When saturated, queue up to `max_queue_depth`; beyond depth, reject new requests with retryable backpressure status.
- **Queue expiration:** Requests exceeding `max_queue_wait_ms` exit as `CANCELLED`/`FAILED` (`EXEC-INFRA-SANDBOX_UNAVAIL`, retryable).
- **Duplicates & recovery:** Deduplicate by `(caller_id, idempotency_key)`. On worker loss, mark in-flight run `EXEC-INFRA-WORKER_CRASH`, trigger orphan cleanup, and reschedule only if policy allows infra retry.

---

## 9.11 Cleanup and recovery

- **Normal cleanup:** Verify zero remaining descendant processes, unmount/delete ephemeral scratch, release quota/slot, set `cleanup_status = CLEANED`.
- **Forced termination:** On timeout, limit violation, or cancel, deliver stop signal, wait `kill_grace_ms`, then force-kill entire process group/tree.
- **Failed cleanup:** Retain partial evidence, mark `cleanup_status = CLEANUP_FAILED` (`EXEC-INFRA-CLEANUP`), quarantine worker slot so it is **not** reused until swept, retry cleanup asynchronously, and alert operator (`ACT-002`).
- **Host restart recovery:** Reconcile in-flight execution records on startup; mark orphaned runs `EXEC-INFRA-WORKER_CRASH` and sweep stale scratch mounts without silently discarding audit records.

---

## 9.12 Reproducibility and determinism

- **Mandatory captures:** `artifact_digest`, `input_digest`, `environment_fingerprint` (OS, kernel, runtime, image digest, dependency lock hash), `ResourcePolicy`, `TimeoutPolicy`, `random_seed` (if provided), and `retry_of_execution_id`.
- **Deterministic execution vs reproducible measurement:** Fixed seeds and pinned artifacts support repeatable logic for deterministic algorithms, but wall-clock timing and peak RSS remain sensitive to OS scheduling, cache state, and host load (`ASM-010`).
- **Limitation:** Bitwise reproducibility across different hardware/OS versions is **not** claimed without empirical verification (`[ASSUMPTION: ASM-013]`).

---

## 9.13 Observability and auditability (Section 15 handoff)

`MOD-A-011` emits structured execution event records (correlated by `correlation_id`, `execution_id`, `request_id`) for Section 15 to aggregate:
- Lifecycle transition events (`REQUESTED` → terminal).
- Resource-limit and policy-violation alerts (`EXEC-CTRL-*`).
- Infrastructure and cleanup fault events (`EXEC-INFRA-*`, `CLEANUP_FAILED`).
- Artifact-digest verification and teardown confirmation logs.

---

## 9.14 Security and safety invariants

| ID | Label | Invariant statement | Verification method |
|---|---|---|---|
| `INV-EXEC-001` | `[REQUIREMENT]` | No execution begins without a validated, authorized `ExecutionRequest` (`IF-018`) | Negative intake tests |
| `INV-EXEC-002` | `[REQUIREMENT]` | No candidate executes outside its assigned isolated boundary | Boundary config & runtime audit |
| `INV-EXEC-003` | `[REQUIREMENT]` | Network access is denied by default | Egress-blocking test |
| `INV-EXEC-004` | `[REQUIREMENT]` | Host filesystem write access is denied by default | Read-only mount / write-attempt test |
| `INV-EXEC-005` | `[REQUIREMENT]` | No execution runs without explicit resource & timeout limits | Missing-limit rejection test |
| `INV-EXEC-006` | `[REQUIREMENT]` | No execution failure is silently dropped or unclassified | Fault-injection audit |
| `INV-EXEC-007` | `[REQUIREMENT]` | Every execution result carries `request_id`, `execution_id`, and `correlation_id` | Schema validation test |
| `INV-EXEC-008` | `[REQUIREMENT]` | `MOD-A-011` never mutates `SAGObject.verification_state` or emits `IF-014` | Static boundary & contract review |
| `INV-EXEC-009` | `[REQUIREMENT]` | Cleanup is attempted after every execution termination path | Forced-fail & timeout cleanup test |
| `INV-EXEC-010` | `[REQUIREMENT]` | `EXEC-INFRA-*` failures never auto-reject a candidate | End-to-end failure-classification test |

---

## 9.15 Experiment and validation strategy

*(Planned validation only — **no tests have been executed or claimed passed**.)*
- **Functional:** Valid MVC candidate run, baseline run, artifact-digest mismatch rejection, idempotency check.
- **Isolation:** Network egress denial, host read/write denial, env-secret stripping, PID visibility check, IPC denial.
- **Resource enforcement:** Infinite loop (`WALL_TIMEOUT`), CPU burn, memory allocation spike, fork bomb, disk fill, output flood.
- **Failure injection & cleanup:** Simulated worker crash, storage error, provisioning error, forced kill orphan sweep, failed-cleanup slot quarantine.
- **Reproducibility, concurrency & audit:** Repeat-run digest stability, multi-worker contention backpressure, log/event correlation completeness.

---

## 9.16 Open questions, assumptions, and decisions

**Existing open questions retained (`OPEN` — NOT closed):**
- `OQ-008` — Sandbox technology choice and formal escape-test criteria.
- `OQ-014` — MVP hardware environment specification.
- `OQ-015` — Interface contract schema versioning (`IF-018..020`).
- `OQ-016` — `IF-006` consumer coordination ownership (`MOD-A-005` ↔ `MOD-A-011`).
- `OQ-018` — Non-termination (`CE-CAND-TERM`) rejection policy.
- `OQ-019` — Statistical methodology parameters.

**New open questions introduced (logged in Section 18):**
- `OQ-021` — Default numerical resource limits, concurrency caps, queue timeouts, and `max_infra_retries` for MVP execution profiles.
- `OQ-022` — Formal retention duration and compression/archival policy for raw `stdout`/`stderr` execution artifacts.

**New assumptions introduced (logged in Section 18):**
- `ASM-012` — Host OS/hypervisor beneath the configured sandbox runtime is operated by trusted `ACT-002` personnel under baseline patch management.
- `ASM-013` — Deterministic candidate execution under pinned seeds/digests does not guarantee identical wall-clock timings or bitwise reproducibility across heterogeneous hardware/OS environments.

---

## 9.17 Traceability matrix

| Concern | IDs / References |
|---|---|
| Owning module & external interface | `MOD-A-011` (`SYS-A-07`), `EXT-002` |
| Upstream / caller modules | `MOD-A-005` (`IF-006`), `MOD-A-009`, `MOD-A-010`, `ACT-002` |
| New proposed interfaces | `IF-018` (`ExecutionDispatch`), `IF-019` (`ExecutionStatusRead`), `IF-020` (`ExecutionCancel`) |
| Preserved existing interfaces | `IF-006`, `IF-011`, `IF-012`, `IF-014`, `IF-016`, `IF-017` (all unchanged) |
| Safety invariants | `INV-EXEC-001..010` |
| Threats | `THR-001..014` |
| Failure taxonomy | `EXEC-CAND-*`, `EXEC-CTRL-*`, `EXEC-INFRA-*` (mapped to `CE-*` & `EVAL-*`) |
| Open questions | `OQ-008`, `OQ-014`, `OQ-015`, `OQ-016`, `OQ-018`, `OQ-019`, `OQ-021`, `OQ-022` |
| Assumptions | `ASM-010`, `ASM-012`, `ASM-013` |
