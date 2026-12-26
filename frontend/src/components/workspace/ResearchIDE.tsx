import type { ReactNode } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { MagicCard } from "../ui/magic-card";
import { BorderBeam } from "../ui/border-beam";
import { NumberTicker } from "../ui/number-ticker";
import { IDELayout } from "../layout/IDELayout";
import {
  AssistantPanel,
  type AssistantMessage,
} from "../layout/AssistantPanel";
import type { WorkspaceSection } from "../layout/Sidebar";
import { DiscoveryCharts } from "./DiscoveryCharts";
import { GraphEditor } from "./GraphEditor";
import { WorkspaceTabs } from "./WorkspaceTabs";

type Provider = {
  id: string;
  configured: boolean;
  default_model: string;
  type: "cloud" | "local";
  supports_byok: boolean;
};

type ProviderHealth = {
  provider: string;
  configured: boolean;
  reachable: boolean;
  status: string;
  installed_models?: string[];
};

type Result = Record<string, unknown>;

interface ResearchIDEProps {
  activeSection: WorkspaceSection;
  onSectionChange: (section: WorkspaceSection) => void;

  apiKey: string;
  onApiKeyChange: (value: string) => void;
  onSaveApiKey: () => void;
  rememberApiKey: boolean;
  onRememberApiKeyChange: (value: boolean) => void;
  onClearApiKey: () => void;

  backendStatus: string;
  catalog: { default_provider: string; providers: Provider[] } | null;
  health: { default_provider: string; providers: ProviderHealth[] } | null;
  selectedProvider: string;
  onProviderChange: (provider: string) => void;
  selectedModel: string;
  onModelChange: (model: string) => void;
  providerApiKey: string;
  onProviderApiKeyChange: (value: string) => void;
  fallbackEnabled: boolean;
  onFallbackChange: (enabled: boolean) => void;

  prompt: string;
  onPromptChange: (value: string) => void;
  aiResult: Result | null;
  aiBusy: boolean;
  onGenerateAI: () => void;

  verticesText: string;
  onVerticesChange: (value: string) => void;
  edgesText: string;
  onEdgesChange: (value: string) => void;
  populationSize: string;
  onPopulationSizeChange: (value: string) => void;
  generations: string;
  onGenerationsChange: (value: string) => void;
  seed: string;
  onSeedChange: (value: string) => void;
  discoveryResult: Result | null;
  discoveryBusy: boolean;
  onRunDiscovery: () => void;

  coverText: string;
  onCoverChange: (value: string) => void;
  verificationResult: Result | null;
  verificationBusy: boolean;
  onVerifyCover: () => void;

  error: string;
  assistantMessages: AssistantMessage[];
  assistantBusy: boolean;
  onSendAssistantMessage: (message: string) => void;
  onClearAssistant?: () => void;

  runHistory?: Result[];
  artifacts?: Result[];
  historyBusy?: boolean;
  onRefreshHistory?: () => void;
  onOpenHistoricalRun?: (run: Result) => void;
}

function readObject(value: unknown): Result | null {
  return typeof value === "object" && value !== null
    ? value as Result
    : null;
}

function readArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function displayValue(value: unknown, fallback = "—"): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return fallback;
}

function Metric({
  label,
  value,
  detail,
  icon,
  numericValue,
}: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
  numericValue?: number;
}) {
  return (
    <MagicCard
      className="ide-metric-card"
      gradientSize={190}
      gradientColor="rgba(167, 139, 250, 0.16)"
      gradientOpacity={0.32}
      gradientFrom="#8b5cf6"
      gradientTo="#38bdf8"
    >
      <div className="ide-metric-inner">
        <div className="ide-metric-top">
          <span className="ide-metric-label">{label}</span>
          <span className="ide-metric-icon">{icon}</span>
        </div>
        <div className="ide-metric-value">
          {numericValue !== undefined && Number.isFinite(numericValue) ? (
            <NumberTicker
              value={numericValue}
              className="ide-metric-ticker"
            />
          ) : (
            value
          )}
        </div>
        <div className="ide-metric-detail">{detail}</div>
        <BorderBeam
          size={90}
          duration={14}
          colorFrom="#8b5cf6"
          colorTo="#38bdf8"
          borderWidth={1}
        />
      </div>
    </MagicCard>
  );
}

function Panel({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="ide-panel">
      <div className="ide-panel-heading">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function JsonOutput({ value }: { value: unknown }) {
  return (
    <details className="ide-json-details">
      <summary>
        <Terminal size={14} />
        Inspect raw API response
      </summary>
      <pre>{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}

export function ResearchIDE(props: ResearchIDEProps) {
  const {
    activeSection,
    onSectionChange,
    apiKey,
    onApiKeyChange,
    onSaveApiKey,
    rememberApiKey,
    onRememberApiKeyChange,
    onClearApiKey,
    backendStatus,
    catalog,
    health,
    selectedProvider,
    onProviderChange,
    selectedModel,
    onModelChange,
    providerApiKey,
    onProviderApiKeyChange,
    fallbackEnabled,
    onFallbackChange,
    prompt,
    onPromptChange,
    aiResult,
    aiBusy,
    onGenerateAI,
    verticesText,
    onVerticesChange,
    edgesText,
    onEdgesChange,
    populationSize,
    onPopulationSizeChange,
    generations,
    onGenerationsChange,
    seed,
    onSeedChange,
    discoveryResult,
    discoveryBusy,
    onRunDiscovery,
    coverText,
    onCoverChange,
    verificationResult,
    verificationBusy,
    onVerifyCover,
    error,
    assistantMessages,
    assistantBusy,
    onSendAssistantMessage,
    onClearAssistant,
    runHistory = [],
    artifacts = [],
    historyBusy = false,
    onRefreshHistory,
    onOpenHistoricalRun,
  } = props;

  const discoveryPayload = readObject(discoveryResult?.result);
  const bestCandidate = readObject(discoveryPayload?.best_candidate);
  const candidateHistory = readArray(discoveryPayload?.candidate_history);
  const providerHealth = health?.providers ?? [];
  const onlineProviders = providerHealth.filter(
    (provider) => provider.reachable,
  ).length;

  const bestCover = Array.isArray(bestCandidate?.cover)
    ? bestCandidate.cover.map(String).join(", ")
    : "—";

  const runId = displayValue(discoveryResult?.run_id, "No run yet");
  const evaluatedCount = displayValue(
    discoveryPayload?.evaluated_candidate_count,
    "—",
  );

  const evaluatedCandidateCount =
    typeof discoveryPayload?.evaluated_candidate_count === "number" &&
    Number.isFinite(discoveryPayload.evaluated_candidate_count)
      ? discoveryPayload.evaluated_candidate_count
      : undefined;

  const providers = catalog?.providers ?? [];

  function openApiSettings() {
    onSectionChange("Settings");

    window.setTimeout(() => {
      const apiKeyInput = document.getElementById("prometheus-api-key");

      apiKeyInput?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      apiKeyInput?.focus({ preventScroll: true });
    }, 80);
  }

  const assistant = (
    <AssistantPanel
      provider={selectedProvider}
      providers={providers.map((provider) => provider.id)}
      onProviderChange={onProviderChange}
      messages={assistantMessages}
      onSend={onSendAssistantMessage}
      onClear={onClearAssistant}
      busy={assistantBusy}
      disabled={!apiKey.trim()}
      onConnectApi={openApiSettings}
    />
  );

  function renderDashboard() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">RESEARCH ENVIRONMENT / OVERVIEW</div>
            <h1>Research dashboard</h1>
            <p>Monitor your computational discovery workspace.</p>
          </div>
          <button
            type="button"
            className={`ide-status-pill ide-status-action ${backendStatus === "Online" ? "is-online" : ""}`}
            onClick={openApiSettings}
            aria-label={`API ${backendStatus}. Open API connection settings`}
            title="Open API connection settings"
          >
            <Activity size={13} />
            API {backendStatus}
          </button>
        </div>

        <div className="ide-metrics-grid">
          <Metric
            label="AI PROVIDERS"
            value={String(providers.length)}
            numericValue={providers.length}
            detail="Providers in catalog"
            icon={<Cpu size={17} />}
          />
          <Metric
            label="ONLINE PROVIDERS"
            value={`${onlineProviders}/${providerHealth.length || providers.length || 0}`}
            detail="Current provider health"
            icon={<Zap size={17} />}
          />
          <Metric
            label="DISCOVERY RUN"
            value={discoveryResult ? "Completed" : "Not started"}
            detail={runId}
            icon={<Activity size={17} />}
          />
          <Metric
            label="CANDIDATES"
            value={evaluatedCount}
            numericValue={evaluatedCandidateCount}
            detail="Evaluated in current result"
            icon={<Database size={17} />}
          />
        </div>

        <div className="ide-dashboard-grid">
          <Panel
            title="Problem graph"
            description="Current minimum vertex cover input"
            action={
              <button
                className="ide-text-button"
                onClick={() => onSectionChange("Problems")}
              >
                Edit problem
              </button>
            }
          >
            <GraphEditor
              verticesText={verticesText}
              edgesText={edgesText}
              coverText={bestCover === "—" ? coverText : bestCover}
              onVerticesChange={onVerticesChange}
              onEdgesChange={onEdgesChange}
              onCoverChange={onCoverChange}
            />
          </Panel>

          <Panel
            title="Latest discovery"
            description="Most recent result in this workspace"
          >
            {discoveryResult ? (
              <div className="ide-result-summary">
                <div className="ide-result-status">
                  <CheckCircle2 size={17} />
                  Discovery completed
                </div>
                <div className="ide-result-row">
                  <span>Run ID</span>
                  <strong>{runId}</strong>
                </div>
                <div className="ide-result-row">
                  <span>Best cover</span>
                  <strong>{bestCover}</strong>
                </div>
                <div className="ide-result-row">
                  <span>Candidate history</span>
                  <strong>{candidateHistory.length}</strong>
                </div>
                <button
                  className="ide-primary-button"
                  onClick={() => onSectionChange("Algorithms")}
                >
                  Open analysis
                </button>
              </div>
            ) : (
              <div className="ide-empty-state">
                <Sparkles size={24} />
                <strong>No discovery run yet</strong>
                <p>Configure a graph and start your first discovery run.</p>
                <button
                  className="ide-primary-button"
                  onClick={() => onSectionChange("Problems")}
                >
                  Configure problem
                </button>
              </div>
            )}
          </Panel>
        </div>

        <Panel title="Recent run history" description="Stored discovery records">
          {runHistory.length === 0 ? (
            <div className="ide-muted-empty">
              {historyBusy ? "Loading stored runs…" : "No stored runs loaded yet."}
            </div>
          ) : (
            <div className="ide-history-list">
              {runHistory.slice(0, 5).map((run, index) => (
                <button
                  className="ide-history-row"
                  key={String(run.run_id ?? run.artifact_id ?? index)}
                  onClick={() => onOpenHistoricalRun?.(run)}
                >
                  <span>
                    <strong>{displayValue(run.run_id, "Discovery run")}</strong>
                    <small>{displayValue(run.created_at_utc, "Stored result")}</small>
                  </span>
                  <span className="ide-history-open">Open →</span>
                </button>
              ))}
            </div>
          )}
        </Panel>
      </div>
    );
  }

  function renderProblems() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">RESEARCH / PROBLEM DEFINITION</div>
            <h1>Problem workspace</h1>
            <p>Define a graph and configure a discovery experiment.</p>
          </div>
        </div>

        <Panel
          title="Graph definition"
          description="Undirected Minimum Vertex Cover problem"
        >
          <GraphEditor
            verticesText={verticesText}
            edgesText={edgesText}
            coverText={coverText}
            onVerticesChange={onVerticesChange}
            onEdgesChange={onEdgesChange}
            onCoverChange={onCoverChange}
          />
        </Panel>

        <Panel
          title="Discovery configuration"
          description="Parameters are validated by the existing API."
        >
          <div className="ide-form-grid">
            <label>
              Population size
              <input
                type="number"
                min="2"
                max="40"
                value={populationSize}
                onChange={(event) => onPopulationSizeChange(event.target.value)}
              />
            </label>
            <label>
              Generations
              <input
                type="number"
                min="0"
                max="20"
                value={generations}
                onChange={(event) => onGenerationsChange(event.target.value)}
              />
            </label>
            <label>
              Random seed
              <input
                type="number"
                min="0"
                value={seed}
                onChange={(event) => onSeedChange(event.target.value)}
              />
            </label>
          </div>
          <div className="ide-action-row">
            <button
              className="ide-primary-button"
              onClick={onRunDiscovery}
              disabled={discoveryBusy || !apiKey.trim()}
            >
              {discoveryBusy ? (
                <RefreshCw size={15} className="ide-spinning" />
              ) : (
                <Play size={15} />
              )}
              {discoveryBusy ? "Running discovery…" : "Run discovery"}
            </button>
            {!apiKey.trim() && (
              <span className="ide-inline-warning">
                Configure your API key in Settings first.
              </span>
            )}
          </div>
        </Panel>
      </div>
    );
  }

  function renderModels() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">AI / PROVIDERS AND MODELS</div>
            <h1>Model configuration</h1>
            <p>Choose an inference provider and configure AI assistance.</p>
          </div>
        </div>

        <Panel title="Provider availability" description="Live provider catalog and health">
          <div className="ide-provider-grid">
            {providers.map((provider) => {
              const status = providerHealth.find(
                (item) => item.provider === provider.id,
              );
              const active = selectedProvider === provider.id;

              return (
                <button
                  key={provider.id}
                  className={`ide-provider-card ${active ? "is-selected" : ""}`}
                  onClick={() => onProviderChange(provider.id)}
                >
                  <span className="ide-provider-card-top">
                    <Cpu size={18} />
                    <span className={`ide-provider-health ${status?.reachable ? "is-online" : status?.configured ? "is-unreachable" : "is-unconfigured"}`}>
                      <span className="ide-provider-health-dot" />
                      {status?.reachable
                        ? "Online"
                        : status?.configured
                          ? "Unreachable"
                          : "Not configured"}
                    </span>
                  </span>
                  <strong>{provider.id.toUpperCase()}</strong>
                  <small>{provider.default_model}</small>
                  <small>{provider.type === "local" ? "Local inference" : "Cloud inference"}</small>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel title="Inference settings" description="These settings are used by the AI generation endpoint">
          <div className="ide-form-grid">
            <label>
              Provider
              <select
                value={selectedProvider}
                onChange={(event) => onProviderChange(event.target.value)}
              >
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.id}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Model override
              <input
                value={selectedModel}
                onChange={(event) => onModelChange(event.target.value)}
                placeholder="Use provider default"
              />
            </label>
          </div>

          {selectedProvider !== "ollama" && (
            <label className="ide-full-field">
              Provider API key (request only)
              <input
                type="password"
                autoComplete="off"
                value={providerApiKey}
                onChange={(event) => onProviderApiKeyChange(event.target.value)}
                placeholder="Enter provider key for this request"
              />
            </label>
          )}

          <label className="ide-checkbox-row">
            <input
              type="checkbox"
              checked={fallbackEnabled}
              onChange={(event) => onFallbackChange(event.target.checked)}
            />
            Enable local Ollama fallback where supported
          </label>
        </Panel>

        <Panel title="AI generation" description="Generate an explanation or research interpretation">
          <label className="ide-full-field">
            Prompt
            <textarea
              rows={5}
              value={prompt}
              onChange={(event) => onPromptChange(event.target.value)}
            />
          </label>
          <button
            className="ide-primary-button"
            onClick={onGenerateAI}
            disabled={aiBusy || !apiKey.trim()}
          >
            {aiBusy ? "Generating…" : "Generate response"}
          </button>
          {aiResult && (
            <div className="ide-ai-result">
              <div className="ide-result-status">
                <Sparkles size={15} />
                {displayValue(aiResult.provider)} / {displayValue(aiResult.model)}
              </div>
              <pre>{displayValue(aiResult.response, JSON.stringify(aiResult, null, 2))}</pre>
            </div>
          )}
        </Panel>
      </div>
    );
  }

  function renderAlgorithms() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">ANALYSIS / DISCOVERY RESULTS</div>
            <h1>Algorithm analysis</h1>
            <p>Inspect candidate history and the best discovered candidate.</p>
          </div>
          <span className="ide-status-pill">
            {discoveryResult ? "Result available" : "Awaiting run"}
          </span>
        </div>

        {!discoveryResult ? (
          <div className="ide-empty-state ide-analysis-empty">
            <div className="ide-analysis-empty-icon">
              <Activity size={27} />
            </div>
            <strong>No discovery result available</strong>
            <p>Run an experiment in the Problems workspace to populate this analysis.</p>
            <button
              className="ide-primary-button"
              onClick={() => onSectionChange("Problems")}
            >
              Open problem workspace
            </button>
          </div>
        ) : (
          <>
            <div className="ide-metrics-grid">
              <Metric
                label="RUN ID"
                value={runId}
                detail="Discovery identifier"
                icon={<Database size={17} />}
              />
              <Metric
                label="EVALUATED CANDIDATES"
                value={evaluatedCount}
            numericValue={evaluatedCandidateCount}
                detail="Backend result count"
                icon={<Activity size={17} />}
              />
              <Metric
                label="BEST COVER SIZE"
                value={displayValue(bestCandidate?.cover_size)}
                numericValue={
                  typeof bestCandidate?.cover_size === "number" &&
                  Number.isFinite(bestCandidate.cover_size)
                    ? bestCandidate.cover_size
                    : undefined
                }
                detail={`Vertices: ${bestCover}`}
                icon={<ShieldCheck size={17} />}
              />
              <Metric
                label="HISTORY RECORDS"
                value={String(candidateHistory.length)}
                numericValue={candidateHistory.length}
                detail="Actual candidate history"
                icon={<Zap size={17} />}
              />
            </div>

            <Panel
              title="Candidate history"
              description="Charts use the candidate records returned by the discovery engine."
            >
              <DiscoveryCharts candidateHistory={candidateHistory} />
            </Panel>

            <Panel title="Best candidate" description="Best candidate returned by the backend">
              {bestCandidate ? (
                <pre className="ide-result-pre">
                  {JSON.stringify(bestCandidate, null, 2)}
                </pre>
              ) : (
                <p className="ide-muted-empty">No best-candidate object was returned.</p>
              )}
            </Panel>

            {typeof discoveryPayload?.research_integrity_note === "string" && (
              <Panel title="Research integrity note">
                <p className="ide-integrity-note">
                  {discoveryPayload.research_integrity_note}
                </p>
              </Panel>
            )}

            <JsonOutput value={discoveryResult} />
          </>
        )}
      </div>
    );
  }

  function renderVerification() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">VALIDATION / MATHEMATICAL CHECK</div>
            <h1>Verification</h1>
            <p>Independently validate a proposed vertex cover.</p>
          </div>
        </div>

        <Panel title="Candidate cover" description="Enter the selected vertices to verify">
          <label className="ide-full-field">
            Vertex cover
            <input
              value={coverText}
              onChange={(event) => onCoverChange(event.target.value)}
              placeholder="Example: 0, 2, 4"
            />
          </label>
          <button
            className="ide-primary-button"
            onClick={onVerifyCover}
            disabled={verificationBusy || !apiKey.trim()}
          >
            {verificationBusy ? "Verifying…" : "Verify cover"}
          </button>
        </Panel>

        {verificationResult && (() => {
          const feasible = verificationResult.feasible === true;
          const rejected = verificationResult.feasible === false;
          const uncoveredEdges = Array.isArray(verificationResult.uncovered_edges)
            ? verificationResult.uncovered_edges
            : [];
          const exactOptimum =
            typeof verificationResult.exact_optimum === "number" &&
            Number.isFinite(verificationResult.exact_optimum)
              ? verificationResult.exact_optimum
              : null;
          const optimalityProven =
            verificationResult.optimality_proven_for_instance === true;

          return (
            <Panel
              title="Verification result"
              description="Independent mathematical validation of the proposed cover"
            >
              <div className={`ide-verification-banner ${feasible ? "is-feasible" : rejected ? "is-rejected" : "is-unknown"}`}>
                {feasible ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
                <div>
                  <strong>
                    {feasible ? "Valid vertex cover" : rejected ? "Cover rejected" : "Verification status unavailable"}
                  </strong>
                  <span>{displayValue(verificationResult.status, "No status returned")}</span>
                </div>
              </div>

              <div className="ide-verification-metrics">
                <div className="ide-verification-card">
                  <span>FEASIBILITY</span>
                  <strong>{feasible ? "Feasible" : rejected ? "Rejected" : "Unknown"}</strong>
                </div>
                <div className="ide-verification-card">
                  <span>COVER SIZE</span>
                  <strong>{displayValue(verificationResult.cover_size)}</strong>
                </div>
                {exactOptimum !== null && (
                  <div className="ide-verification-card">
                    <span>EXACT OPTIMUM</span>
                    <strong>{exactOptimum}</strong>
                  </div>
                )}
                <div className="ide-verification-card">
                  <span>OPTIMALITY</span>
                  <strong>{optimalityProven ? "Proven" : "Not proven"}</strong>
                </div>
              </div>

              {uncoveredEdges.length > 0 && (
                <div className="ide-uncovered-section">
                  <div className="ide-uncovered-heading">
                    <strong>Uncovered edges</strong>
                    <span>{uncoveredEdges.length} edge{uncoveredEdges.length === 1 ? "" : "s"}</span>
                  </div>
                  <div className="ide-uncovered-pills">
                    {uncoveredEdges.map((edge, index) => {
                      const pair = Array.isArray(edge) ? edge : [];
                      return (
                        <span className="ide-uncovered-pill" key={`${String(pair[0])}-${String(pair[1])}-${index}`}>
                          {pair.length === 2 ? `${String(pair[0])} — ${String(pair[1])}` : "Invalid edge data"}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {typeof verificationResult.note === "string" && (
                <p className="ide-verification-note">{verificationResult.note}</p>
              )}

              <div className="ide-verification-actions">
                <button
                  type="button"
                  className="ide-secondary-button"
                  onClick={() => onSectionChange("Problems")}
                >
                  <Activity size={14} />
                  Preview cover on graph
                </button>
                <span className="ide-muted-inline">
                  The graph editor highlights the currently entered cover.
                </span>
              </div>

              <JsonOutput value={verificationResult} />
            </Panel>
          );
        })()}
      </div>
    );
  }

  function renderHistory() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">RESEARCH / EXECUTION RECORDS</div>
            <h1>Run history</h1>
            <p>Previously stored discovery executions.</p>
          </div>
          <button
            className="ide-secondary-button"
            onClick={onRefreshHistory}
            disabled={historyBusy}
          >
            <RefreshCw size={14} className={historyBusy ? "ide-spinning" : ""} />
            Refresh
          </button>
        </div>

        <Panel title="Stored discovery runs">
          {runHistory.length === 0 ? (
            <div className="ide-muted-empty">
              {historyBusy ? "Loading run history…" : "No stored discovery runs found."}
            </div>
          ) : (
            <div className="ide-history-list">
              {runHistory.map((run, index) => (
                <button
                  className="ide-history-row"
                  key={String(run.run_id ?? run.artifact_id ?? index)}
                  onClick={() => onOpenHistoricalRun?.(run)}
                >
                  <span>
                    <strong>{displayValue(run.run_id, "Discovery run")}</strong>
                    <small>{displayValue(run.created_at_utc, "Stored record")}</small>
                  </span>
                  <span className="ide-history-open">Open →</span>
                </button>
              ))}
            </div>
          )}
        </Panel>
      </div>
    );
  }

  function renderArtifacts() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">RESEARCH / PERSISTED DATA</div>
            <h1>Artifacts</h1>
            <p>Browse artifact metadata stored by PROMETHEUS.</p>
          </div>
        </div>

        <Panel title="Artifact catalog">
          {artifacts.length === 0 ? (
            <div className="ide-muted-empty">No artifact metadata loaded.</div>
          ) : (
            <div className="ide-history-list">
              {artifacts.map((artifact, index) => (
                <article
                  className="ide-history-row ide-artifact-row"
                  key={String(artifact.artifact_id ?? index)}
                >
                  <span>
                    <strong>{displayValue(artifact.artifact_type, "Artifact")}</strong>
                    <small>{displayValue(artifact.artifact_id)}</small>
                  </span>
                  <span className="ide-artifact-version">
                    v{displayValue(artifact.version, "—")}
                  </span>
                </article>
              ))}
            </div>
          )}
        </Panel>
      </div>
    );
  }

  function renderSettings() {
    return (
      <div className="ide-page">
        <div className="ide-page-heading">
          <div>
            <div className="ide-eyebrow">SYSTEM / CONNECTION</div>
            <h1>Workspace settings</h1>
            <p>Configure the connection to your PROMETHEUS API.</p>
          </div>
        </div>

        <Panel title="API authentication" description="The application API key is separate from provider BYOK credentials.">
          <label className="ide-full-field">
            PROMETHEUS API key
            <input
              id="prometheus-api-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(event) => onApiKeyChange(event.target.value)}
              placeholder="Enter your application API key"
            />
          </label>
          <label className="ide-remember-key">
            <input
              type="checkbox"
              checked={rememberApiKey}
              onChange={(event) => onRememberApiKeyChange(event.target.checked)}
            />
            <span>
              <strong>Remember key on this device</strong>
              <small>
                Optional. Saves the application key in browser local storage.
                Do not enable on a shared device.
              </small>
            </span>
          </label>

          <div className="ide-action-row">
            <button
              type="button"
              className="ide-primary-button"
              onClick={onSaveApiKey}
              disabled={!apiKey.trim()}
            >
              Save API key
            </button>
            <button
              type="button"
              className="ide-secondary-button"
              onClick={onClearApiKey}
            >
              Clear key
            </button>
            <span className="ide-muted-inline">
              Session storage is the default. Provider BYOK keys are never remembered.
            </span>
          </div>
        </Panel>

        <Panel title="Service status">
          <div className="ide-result-row">
            <span>Backend API</span>
            <strong>{backendStatus}</strong>
          </div>
          <div className="ide-result-row">
            <span>Provider catalog</span>
            <strong>{catalog ? `${catalog.providers.length} providers` : "Not loaded"}</strong>
          </div>
          <div className="ide-result-row">
            <span>Provider health</span>
            <strong>{health ? `${onlineProviders} reachable` : "Not loaded"}</strong>
          </div>
        </Panel>
      </div>
    );
  }

  let content: ReactNode;

  switch (activeSection) {
    case "Problems":
      content = renderProblems();
      break;
    case "Models":
      content = renderModels();
      break;
    case "Algorithms":
      content = renderAlgorithms();
      break;
    case "Run History":
      content = renderHistory();
      break;
    case "Artifacts":
      content = renderArtifacts();
      break;
    case "Verification":
      content = renderVerification();
      break;
    case "Settings":
      content = renderSettings();
      break;
    case "Dashboard":
    default:
      content = renderDashboard();
      break;
  }

  return (
    <IDELayout
      activeSection={activeSection}
      onSectionChange={onSectionChange}
      assistant={assistant}
      apiConnected={Boolean(catalog)}
    >
      <div className="ide-workspace-header">
        <WorkspaceTabs
          activeSection={activeSection}
          onSectionChange={onSectionChange}
          runAvailable={Boolean(discoveryResult)}
        />
      </div>

      {error && (
        <div className="ide-error-banner" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {content}
    </IDELayout>
  );
}