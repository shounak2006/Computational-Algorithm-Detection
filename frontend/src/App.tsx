import { useCallback, useEffect, useState } from "react";
import { ResearchIDE } from "@/components/workspace/ResearchIDE";
import type { AssistantMessage } from "@/components/layout/AssistantPanel";
import type { WorkspaceSection } from "@/components/layout/Sidebar";

type ProviderId = "groq" | "gemini" | "anthropic" | "ollama";

type Provider = {
  id: ProviderId;
  configured: boolean;
  default_model: string;
  type: "cloud" | "local";
  supports_byok: boolean;
};

type ProviderHealth = {
  provider: ProviderId;
  configured: boolean;
  reachable: boolean;
  status: string;
  installed_models?: string[];
  configured_model_available?: boolean;
};

type Catalog = {
  default_provider: ProviderId;
  providers: Provider[];
};

type Health = {
  default_provider: ProviderId;
  providers: ProviderHealth[];
};

type MVCProblem = {
  problem_type: "minimum_vertex_cover";
  vertices: number[];
  edges: [number, number][];
  directed: false;
};

type APIResult = Record<string, unknown>;

const initialVertices = "0, 1, 2, 3, 4";
const initialEdges = "0-1, 1-2, 2-3, 3-4, 0-4, 1-3";

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === "object" && data !== null && "detail" in data) {
    const detail = (data as { detail?: unknown }).detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

async function apiRequest<T>(
  path: string,
  apiKey: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);

  if (apiKey.trim()) {
    headers.set("X-API-Key", apiKey.trim());
  }

  if (init.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(data, `Request failed with HTTP ${response.status}`),
    );
  }

  return data as T;
}

function parseGraph(
  vertexText: string,
  edgeText: string,
): MVCProblem {
  const vertices = vertexText
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);

  if (
    vertices.length === 0 ||
    vertices.some((vertex) => !Number.isSafeInteger(vertex))
  ) {
    throw new Error("Enter a valid list of integer vertices.");
  }

  if (new Set(vertices).size !== vertices.length) {
    throw new Error("Vertex IDs must be unique.");
  }

  const edgeParts = edgeText
    .split(/[;\n]+|,\s*(?=-?\d+\s*[-,])/)
    .map((part) => part.trim())
    .filter(Boolean);

  const edges: [number, number][] = edgeParts.map((part) => {
    const match = part.match(
      /^\(?\s*(-?\d+)\s*[-,]\s*(-?\d+)\s*\)?$/,
    );

    if (!match) {
      throw new Error(
        `Invalid edge "${part}". Use the format 0-1, 1-2.`,
      );
    }

    return [Number(match[1]), Number(match[2])];
  });

  const vertexSet = new Set(vertices);
  const normalizedEdges = new Set<string>();

  for (const [u, v] of edges) {
    if (u === v) {
      throw new Error(`Self-loop (${u}, ${v}) is not allowed.`);
    }

    if (!vertexSet.has(u) || !vertexSet.has(v)) {
      throw new Error(`Edge (${u}, ${v}) references an unknown vertex.`);
    }

    const key = `${Math.min(u, v)}-${Math.max(u, v)}`;

    if (normalizedEdges.has(key)) {
      throw new Error(`Duplicate undirected edge: ${key}.`);
    }

    normalizedEdges.add(key);
  }

  return {
    problem_type: "minimum_vertex_cover",
    vertices,
    edges,
    directed: false,
  };
}

function normalizeApiKey(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2) {
    const quote = trimmed[0];
    if ((quote === '"' || quote === "'") && trimmed.endsWith(quote)) {
      return trimmed.slice(1, -1).trim();
    }
  }
  return trimmed;
}

function App() {
  const [rememberApiKey, setRememberApiKey] = useState(() => {
    try {
      return localStorage.getItem("prometheus_remember_api_key") === "true";
    } catch {
      return false;
    }
  });

  const [apiKey, setApiKey] = useState(() => {
    try {
      const sessionKey = sessionStorage.getItem("prometheus_api_key");
      if (sessionKey) return sessionKey;

      if (localStorage.getItem("prometheus_remember_api_key") === "true") {
        return localStorage.getItem("prometheus_api_key") ?? "";
      }
    } catch {
      return "";
    }

    return "";
  });

  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [backendStatus, setBackendStatus] = useState("Checking");
  const [selectedProvider, setSelectedProvider] =
    useState<ProviderId>("ollama");
  const [selectedModel, setSelectedModel] = useState("");
  const [providerApiKey, setProviderApiKey] = useState("");
  const [fallbackEnabled, setFallbackEnabled] = useState(true);
  const [prompt, setPrompt] = useState(
    "Explain the Minimum Vertex Cover problem and describe an efficient approach for finding a valid vertex cover.",
  );
  const [aiResult, setAiResult] = useState<APIResult | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const [verticesText, setVerticesText] = useState(initialVertices);
  const [edgesText, setEdgesText] = useState(initialEdges);
  const [populationSize, setPopulationSize] = useState("8");
  const [generations, setGenerations] = useState("2");
  const [seed, setSeed] = useState("42");
  const [discoveryResult, setDiscoveryResult] = useState<APIResult | null>(
    null,
  );
  const [discoveryBusy, setDiscoveryBusy] = useState(false);

  const [coverText, setCoverText] = useState("0, 2, 4");
  const [verificationResult, setVerificationResult] =
    useState<APIResult | null>(null);
  const [verificationBusy, setVerificationBusy] = useState(false);

  const [error, setError] = useState("");
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>("Dashboard");

  const [assistantMessages, setAssistantMessages] =
    useState<AssistantMessage[]>([]);
  const [assistantBusy, setAssistantBusy] = useState(false);

  const [runHistory, setRunHistory] = useState<APIResult[]>([]);
  const [artifacts, setArtifacts] = useState<APIResult[]>([]);
  const [historyBusy, setHistoryBusy] = useState(false);

  const refresh = useCallback(async (keyOverride?: string) => {
    try {
      const backend = await fetch("/api/v1/health");
      if (!backend.ok) throw new Error("Backend health check failed.");
      setBackendStatus("Online");
    } catch {
      setBackendStatus("Offline");
    }

    const activeKey = normalizeApiKey(keyOverride ?? apiKey);

    if (!activeKey) {
      setCatalog(null);
      setHealth(null);
      return;
    }

    try {
      const [catalogData, healthData] = await Promise.all([
        apiRequest<Catalog>("/api/v1/ai/providers", activeKey),
        apiRequest<Health>("/api/v1/ai/health", activeKey),
      ]);

      setCatalog(catalogData);
      setHealth(healthData);
      setError("");

      setSelectedProvider((current) => {
        const exists = catalogData.providers.some(
          (provider) => provider.id === current,
        );
        return exists ? current : catalogData.default_provider;
      });
    } catch (cause) {
      setCatalog(null);
      setHealth(null);
      setError(
        cause instanceof Error ? cause.message : "Unable to load provider status.",
      );
    }
  }, [apiKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [refresh]);

  function saveApiKey() {
    const normalizedKey = normalizeApiKey(apiKey);

    if (!normalizedKey) {
      setCatalog(null);
      setHealth(null);
      setError("Enter your PROMETHEUS API key before connecting.");
      return;
    }

    try {
      sessionStorage.setItem("prometheus_api_key", normalizedKey);

      if (rememberApiKey) {
        localStorage.setItem("prometheus_api_key", normalizedKey);
        localStorage.setItem("prometheus_remember_api_key", "true");
      } else {
        localStorage.removeItem("prometheus_api_key");
        localStorage.removeItem("prometheus_remember_api_key");
      }

      setApiKey(normalizedKey);
      setError("");
      void refresh(normalizedKey);
    } catch {
      setError("Browser storage is unavailable. Check your browser privacy settings.");
    }
  }

  function clearApiKey() {
    try {
      sessionStorage.removeItem("prometheus_api_key");
    } catch {
      // Continue clearing the other storage location.
    }

    try {
      localStorage.removeItem("prometheus_api_key");
      localStorage.removeItem("prometheus_remember_api_key");
    } catch {
      // The in-memory key is still cleared below.
    }

    setApiKey("");
    setRememberApiKey(false);
    setError("");
  }

  async function generateAI() {
    if (!apiKey.trim()) {
      setError("Enter your PROMETHEUS API key before generating.");
      return;
    }

    if (!prompt.trim()) {
      setError("Enter a prompt first.");
      return;
    }

    setAiBusy(true);
    setError("");
    setAiResult(null);

    try {
      const body: {
        provider: ProviderId;
        prompt: string;
        fallback_enabled: boolean;
        model?: string;
      } = {
        provider: selectedProvider,
        prompt: prompt.trim(),
        fallback_enabled: fallbackEnabled,
      };

      const providerHeaders: Record<string, string> = {};
      const trimmedProviderKey = providerApiKey.trim();

      if (trimmedProviderKey) {
        const headerByProvider: Partial<Record<ProviderId, string>> = {
          groq: "X-Groq-API-Key",
          gemini: "X-Gemini-API-Key",
          anthropic: "X-Anthropic-API-Key",
        };

        const headerName = headerByProvider[selectedProvider];
        if (headerName) {
          providerHeaders[headerName] = trimmedProviderKey;
        }
      }

      if (selectedModel.trim()) {
        body.model = selectedModel.trim();
      }

      const result = await apiRequest<{
        provider: string;
        model: string;
        response: string;
        latency_ms: number;
        requested_provider: string;
        fallback_used: boolean;
        fallback_reason: string | null;
      }>("/api/v1/ai/generate", apiKey, {
        method: "POST",
        headers: providerHeaders,
        body: JSON.stringify(body),
      });

      setAiResult(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "AI generation failed.");
    } finally {
      setAiBusy(false);
    }
  }

  async function runDiscovery() {
    if (!apiKey.trim()) {
      setError("Enter your PROMETHEUS API key before running discovery.");
      return;
    }

    setDiscoveryBusy(true);
    setError("");
    setDiscoveryResult(null);
    setVerificationResult(null);

    try {
      const problem = parseGraph(verticesText, edgesText);
      const population = Number(populationSize);
      const generationCount = Number(generations);
      const randomSeed = Number(seed);

      if (!Number.isInteger(population) || population < 2 || population > 40) {
        throw new Error("Population size must be an integer from 2 to 40.");
      }

      if (
        !Number.isInteger(generationCount) ||
        generationCount < 0 ||
        generationCount > 20
      ) {
        throw new Error("Generations must be an integer from 0 to 20.");
      }

      if (
        !Number.isSafeInteger(randomSeed) ||
        randomSeed < 0 ||
        randomSeed > 2147483647
      ) {
        throw new Error("Seed must be a non-negative 32-bit integer.");
      }

      const result = await apiRequest<APIResult>(
        "/api/v1/discovery/runs",
        apiKey,
        {
          method: "POST",
          body: JSON.stringify({
            problem,
            population_size: population,
            generations: generationCount,
            seed: randomSeed,
          }),
        },
      );

      setDiscoveryResult(result);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Discovery execution failed.",
      );
    } finally {
      setDiscoveryBusy(false);
    }
  }

  async function verifyCover() {
    if (!apiKey.trim()) {
      setError("Enter your PROMETHEUS API key before verification.");
      return;
    }

    setVerificationBusy(true);
    setError("");
    setVerificationResult(null);

    try {
      const problem = parseGraph(verticesText, edgesText);
      const cover = coverText
        .split(/[,\s]+/)
        .filter(Boolean)
        .map(Number);

      if (
        cover.length === 0 ||
        cover.some((vertex) => !Number.isSafeInteger(vertex))
      ) {
        throw new Error("Enter a valid comma-separated vertex cover.");
      }

      const result = await apiRequest<APIResult>(
        "/api/v1/verification/mvc",
        apiKey,
        {
          method: "POST",
          body: JSON.stringify({ problem, cover }),
        },
      );

      setVerificationResult(result);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Verification failed.",
      );
    } finally {
      setVerificationBusy(false);
    }
  }

  const loadRunHistory = useCallback(async () => {
    if (!apiKey.trim()) {
      setRunHistory([]);
      setArtifacts([]);
      return;
    }

    setHistoryBusy(true);

    try {
      const catalogData = await apiRequest<{ items?: unknown[] }>(
        "/api/v1/artifacts?limit=50",
        apiKey,
      );

      const metadata = Array.isArray(catalogData.items)
        ? catalogData.items.filter(
            (item): item is APIResult =>
              typeof item === "object" && item !== null,
          )
        : [];

      setArtifacts(metadata);

      const runArtifacts = metadata
        .filter(
          (item) =>
            item.artifact_type === "discovery_run" &&
            typeof item.artifact_id === "string",
        )
        .slice(0, 12);

      const loadedRuns = await Promise.allSettled(
        runArtifacts.map(async (artifact): Promise<APIResult> => {
          const detail = await apiRequest<APIResult>(
            `/api/v1/artifacts/${encodeURIComponent(String(artifact.artifact_id))}`,
            apiKey,
          );

          const payload =
            typeof detail.payload === "object" && detail.payload !== null
              ? detail.payload as APIResult
              : null;

          if (!payload || typeof payload.run_id !== "string") {
            throw new Error("Discovery artifact has no run ID.");
          }

          const run = await apiRequest<APIResult>(
            `/api/v1/discovery/runs/${encodeURIComponent(payload.run_id)}`,
            apiKey,
          );

          return {
            ...run,
            artifact_id: artifact.artifact_id,
          };
        }),
      );

      const successfulRuns = loadedRuns
        .filter((item) => item.status === "fulfilled")
        .map((item) => item.value)
        .sort((a, b) =>
          String(b.created_at_utc ?? "").localeCompare(
            String(a.created_at_utc ?? ""),
          ),
        );

      setRunHistory(successfulRuns);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to load discovery history.",
      );
    } finally {
      setHistoryBusy(false);
    }
  }, [apiKey]);

  useEffect(() => {
    if (!apiKey.trim()) return;

    const timer = window.setTimeout(() => {
      void loadRunHistory();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [apiKey, loadRunHistory]);

  async function openHistoricalRun(run: APIResult) {
    setDiscoveryResult(run);
    setVerificationResult(null);
    setActiveSection("Algorithms");

    const problem =
      typeof run.problem === "object" && run.problem !== null
        ? run.problem as Record<string, unknown>
        : null;

    if (
      problem &&
      Array.isArray(problem.vertices) &&
      Array.isArray(problem.edges)
    ) {
      setVerticesText(problem.vertices.join(", "));
      setEdgesText(
        problem.edges
          .map((edge) =>
            Array.isArray(edge) ? `${edge[0]}-${edge[1]}` : "",
          )
          .filter(Boolean)
          .join(", "),
      );
    }

    const config =
      typeof run.config === "object" && run.config !== null
        ? run.config as Record<string, unknown>
        : null;

    if (config) {
      if (config.population_size !== undefined) {
        setPopulationSize(String(config.population_size));
      }
      if (config.generations !== undefined) {
        setGenerations(String(config.generations));
      }
      if (run.seed !== undefined) {
        setSeed(String(run.seed));
      }
    }
  }

  async function sendAssistantMessage(message: string) {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || assistantBusy) return;

    if (!apiKey.trim()) {
      setError("Connect your PROMETHEUS API key before using the assistant.");
      return;
    }

    const userMessage: AssistantMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedMessage,
    };

    const nextMessages = [...assistantMessages, userMessage];

    setAssistantMessages(nextMessages);
    setAssistantBusy(true);
    setError("");

    try {
      const recentConversation = nextMessages
        .slice(-10)
        .map((item) => `${item.role.toUpperCase()}: ${item.content}`)
        .join("\n\n");

      const runContext = discoveryResult
        ? JSON.stringify(discoveryResult).slice(0, 8000)
        : "No discovery run is currently selected.";

      const graphContext = JSON.stringify({
        problem_type: "minimum_vertex_cover",
        vertices: verticesText,
        edges: edgesText,
        proposed_cover: coverText,
      }).slice(0, 4000);

      const verificationContext = verificationResult
        ? JSON.stringify(verificationResult).slice(0, 4000)
        : "No verification result is currently available.";

      const assistantPrompt = [
        "You are the PROMETHEUS computational research assistant.",
        "Help analyze Minimum Vertex Cover graphs and discovery results.",
        "Use the active graph and proposed cover as the current workspace context.",
        "Distinguish mathematical verification from heuristic observations.",
        "Do not claim a result is optimal unless the available evidence proves it.",
        "If verification is rejected, explain the uncovered edges supplied by the verifier.",
        "",
        "ACTIVE GRAPH CONTEXT:",
        graphContext,
        "",
        "SELECTED DISCOVERY CONTEXT:",
        runContext,
        "",
        "LATEST VERIFICATION CONTEXT:",
        verificationContext,
        "",
        "RECENT CONVERSATION:",
        recentConversation,
        "",
        "Respond to the latest user message.",
      ].join("\n");

      const body: {
        provider: ProviderId;
        prompt: string;
        fallback_enabled: boolean;
        model?: string;
      } = {
        provider: selectedProvider,
        prompt: assistantPrompt,
        fallback_enabled: fallbackEnabled,
      };

      if (selectedModel.trim()) {
        body.model = selectedModel.trim();
      }

      const providerHeaders: Record<string, string> = {};
      const trimmedProviderKey = providerApiKey.trim();

      const headerByProvider: Partial<Record<ProviderId, string>> = {
        groq: "X-Groq-API-Key",
        gemini: "X-Gemini-API-Key",
        anthropic: "X-Anthropic-API-Key",
      };

      const headerName = headerByProvider[selectedProvider];

      if (trimmedProviderKey && headerName) {
        providerHeaders[headerName] = trimmedProviderKey;
      }

      const result = await apiRequest<{
        response: string;
        provider?: string;
        model?: string;
      }>("/api/v1/ai/generate", apiKey, {
        method: "POST",
        headers: providerHeaders,
        body: JSON.stringify(body),
      });

      setAssistantMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: result.response,
        },
      ]);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The research assistant request failed.",
      );
    } finally {
      setAssistantBusy(false);
    }
  }
  return (
    <ResearchIDE
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      apiKey={apiKey}
      onApiKeyChange={setApiKey}
      onSaveApiKey={saveApiKey}
      rememberApiKey={rememberApiKey}
      onRememberApiKeyChange={setRememberApiKey}
      onClearApiKey={clearApiKey}
      backendStatus={backendStatus}
      catalog={catalog}
      health={health}
      selectedProvider={selectedProvider}
      onProviderChange={(provider) => setSelectedProvider(provider as ProviderId)}
      selectedModel={selectedModel}
      onModelChange={setSelectedModel}
      providerApiKey={providerApiKey}
      onProviderApiKeyChange={setProviderApiKey}
      fallbackEnabled={fallbackEnabled}
      onFallbackChange={setFallbackEnabled}
      prompt={prompt}
      onPromptChange={setPrompt}
      aiResult={aiResult}
      aiBusy={aiBusy}
      onGenerateAI={generateAI}
      verticesText={verticesText}
      onVerticesChange={setVerticesText}
      edgesText={edgesText}
      onEdgesChange={setEdgesText}
      populationSize={populationSize}
      onPopulationSizeChange={setPopulationSize}
      generations={generations}
      onGenerationsChange={setGenerations}
      seed={seed}
      onSeedChange={setSeed}
      discoveryResult={discoveryResult}
      discoveryBusy={discoveryBusy}
      onRunDiscovery={runDiscovery}
      coverText={coverText}
      onCoverChange={setCoverText}
      verificationResult={verificationResult}
      verificationBusy={verificationBusy}
      onVerifyCover={verifyCover}
      error={error}
      assistantMessages={assistantMessages}
      assistantBusy={assistantBusy}
      onSendAssistantMessage={sendAssistantMessage}
      onClearAssistant={() => setAssistantMessages([])}
      runHistory={runHistory}
      artifacts={artifacts}
      historyBusy={historyBusy}
      onRefreshHistory={loadRunHistory}
      onOpenHistoricalRun={openHistoricalRun}
    />
  );
}

export default App;


