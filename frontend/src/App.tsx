import { useCallback, useEffect, useState } from "react";
import { LandingPage, AuthPage, ProviderSetupPage } from "@/components/public/PublicPages";
import { ResearchIDE } from "@/components/workspace/ResearchIDE";
import type { AssistantMessage } from "@/components/layout/AssistantPanel";
import type { WorkspaceSection } from "@/components/layout/Sidebar";

type ProviderId = "groq" | "gemini" | "anthropic";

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

type AccountUser = {
  user_id: string;
  email: string;
  created_at_utc: string;
};

type CredentialProvider = "groq" | "gemini" | "anthropic";

type CredentialStatus = {
  provider: CredentialProvider;
  configured: boolean;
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

function getCsrfToken(): string {
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("prometheus_csrf="));

  if (!cookie) return "";

  try {
    return decodeURIComponent(cookie.slice("prometheus_csrf=".length));
  } catch {
    return "";
  }
}

async function apiRequest<T>(
  path: string,
  _legacyApiKey: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const method = (init.method ?? "GET").toUpperCase();

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set("X-CSRF-Token", csrfToken);
    }
  }

  const response = await fetch(path, {
    ...init,
    method,
    headers,
    credentials: "include",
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

function App() {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [authStatus, setAuthStatus] = useState<
    "checking" | "signed-out" | "signed-in"
  >("checking");
  const [route, setRoute] = useState(() => window.location.pathname || "/");
  const [error, setError] = useState("");

  const navigate = useCallback((nextPath: string) => {
    const allowedPaths = ["/", "/login", "/signup", "/setup", "/settings/providers", "/workspace"];
    const safePath = allowedPaths.includes(nextPath) ? nextPath : "/";

    if (window.location.pathname !== safePath) {
      window.history.pushState({}, "", safePath);
    }

    setRoute(safePath);
    setError("");
  }, [setError]);
  const [authBusy, setAuthBusy] = useState(false);
  const [credentialStatus, setCredentialStatus] = useState<
    CredentialStatus[]
  >([]);

  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [backendStatus, setBackendStatus] = useState("Checking");
  const [selectedProvider, setSelectedProvider] =
    useState<ProviderId>("groq");
  const [selectedModel, setSelectedModel] = useState("");
  const [credentialBusy, setCredentialBusy] = useState(false);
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

  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>("Dashboard");

  const [assistantMessages, setAssistantMessages] =
    useState<AssistantMessage[]>([]);
  const [assistantBusy, setAssistantBusy] = useState(false);

  const [runHistory, setRunHistory] = useState<APIResult[]>([]);
  const [artifacts, setArtifacts] = useState<APIResult[]>([]);
  const [historyBusy, setHistoryBusy] = useState(false);

  const refresh = useCallback(async (): Promise<CredentialStatus[]> => {
    try {
      const backend = await fetch("/api/v1/health");
      if (!backend.ok) throw new Error("Backend health check failed.");
      setBackendStatus("Online");
    } catch {
      setBackendStatus("Offline");
    }

    let session: { user: AccountUser };

    try {
      session = await apiRequest<{ user: AccountUser }>(
        "/api/v1/auth/me",
        "",
      );
    } catch (cause) {
      setUser(null);
      setAuthStatus("signed-out");
      setCatalog(null);
      setHealth(null);
      setCredentialStatus([]);
      setRunHistory([]);
      setArtifacts([]);

      if (
        cause instanceof Error &&
        !cause.message.includes("HTTP 401") &&
        !cause.message.includes("HTTP 403")
      ) {
        setError(cause.message);
      }
      return [];
    }

    setUser(session.user);

    const [catalogResult, healthResult, credentialsResult] =
      await Promise.allSettled([
        apiRequest<Catalog>("/api/v1/ai/providers", ""),
        apiRequest<Health>("/api/v1/ai/health", ""),
        apiRequest<{ providers: CredentialStatus[] }>(
          "/api/v1/ai/credentials",
          "",
        ),
      ]);

    if (catalogResult.status === "fulfilled") {
      const catalogData = catalogResult.value;
      setCatalog(catalogData);
      setSelectedProvider((current) => {
        const exists = catalogData.providers.some(
          (provider) => provider.id === current,
        );
        return exists ? current : catalogData.default_provider;
      });
    } else {
      setCatalog(null);
      setError(
        catalogResult.reason instanceof Error
          ? catalogResult.reason.message
          : "Unable to load provider catalog.",
      );
    }

    setHealth(
      healthResult.status === "fulfilled" ? healthResult.value : null,
    );

    const refreshedCredentials =
      credentialsResult.status === "fulfilled"
        ? credentialsResult.value.providers
        : [];

    setCredentialStatus(refreshedCredentials);
    setAuthStatus("signed-in");
    return refreshedCredentials;
  }, [setError]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [refresh]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(window.location.pathname || "/");
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (authStatus === "checking") return;

    const protectedRoute =
      route === "/workspace" ||
      route === "/setup" ||
      route === "/settings/providers";

    const redirectPath =
      protectedRoute && authStatus !== "signed-in"
        ? "/login"
        : (route === "/login" || route === "/signup") &&
            authStatus === "signed-in"
          ? credentialStatus.some((item) => item.configured)
            ? "/workspace"
            : "/setup"
          : null;

    if (!redirectPath) return;

    const timer = window.setTimeout(() => {
      navigate(redirectPath);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [authStatus, credentialStatus, navigate, route]);

  async function login(email: string, password: string) {
    setAuthBusy(true);
    setError("");

    try {
      const result = await apiRequest<{ user: AccountUser }>(
        "/api/v1/auth/login",
        "",
        {
          method: "POST",
          body: JSON.stringify({ email: email.trim(), password }),
        },
      );

      setUser(result.user);
      const credentials = await refresh();
      navigate(credentials.some((item) => item.configured) ? "/workspace" : "/setup");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function register(email: string, password: string) {
    setAuthBusy(true);
    setError("");

    try {
      const result = await apiRequest<{ user: AccountUser }>(
        "/api/v1/auth/register",
        "",
        {
          method: "POST",
          body: JSON.stringify({ email: email.trim(), password }),
        },
      );

      setUser(result.user);
      const credentials = await refresh();
      navigate(credentials.some((item) => item.configured) ? "/workspace" : "/setup");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registration failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout() {
    setAuthBusy(true);
    setError("");

    try {
      await apiRequest<void>("/api/v1/auth/logout", "", {
        method: "POST",
      });

      setUser(null);
      setAuthStatus("signed-out");
      setCatalog(null);
      setHealth(null);
      setCredentialStatus([]);
      setRunHistory([]);
      setArtifacts([]);
      setAssistantMessages([]);
      setAiResult(null);
      setDiscoveryResult(null);
      setVerificationResult(null);
      navigate("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-out failed.");
    } finally {
      setAuthBusy(false);
    }
  }


  async function saveProviderCredential(
    provider: CredentialProvider,
    apiKeyValue: string,
  ) {
    const value = apiKeyValue.trim();

    if (!value) {
      setError("Enter a provider API key first.");
      throw new Error("Provider API key is empty.");
    }

    setCredentialBusy(true);
    setError("");

    try {
      await apiRequest<{ provider: string; configured: boolean }>(
        `/api/v1/ai/credentials/${provider}`,
        "",
        {
          method: "PUT",
          body: JSON.stringify({ api_key: value }),
        },
      );

      const [credentials, refreshedHealth] = await Promise.all([
        apiRequest<{ providers: CredentialStatus[] }>(
          "/api/v1/ai/credentials",
          "",
        ),
        apiRequest<Health>("/api/v1/ai/health", ""),
      ]);

      setCredentialStatus(credentials.providers);
      setHealth(refreshedHealth);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to save provider credentials.",
      );
      throw cause;
    } finally {
      setCredentialBusy(false);
    }
  }

  async function deleteProviderCredential(provider: CredentialProvider) {
    setCredentialBusy(true);
    setError("");

    try {
      await apiRequest<{ provider: string; deleted: boolean }>(
        `/api/v1/ai/credentials/${provider}`,
        "",
        { method: "DELETE" },
      );

      const [credentials, refreshedHealth] = await Promise.all([
        apiRequest<{ providers: CredentialStatus[] }>(
          "/api/v1/ai/credentials",
          "",
        ),
        apiRequest<Health>("/api/v1/ai/health", ""),
      ]);

      setCredentialStatus(credentials.providers);
      setHealth(refreshedHealth);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to remove provider credentials.",
      );
      throw cause;
    } finally {
      setCredentialBusy(false);
    }
  }
  async function generateAI() {
    if (!user) {
      setError("Sign in before generating an AI response.");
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
        model?: string;
      } = {
        provider: selectedProvider,
        prompt: prompt.trim(),
      };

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
      }>("/api/v1/ai/generate", "", {
        method: "POST",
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
        "",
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
        "",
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

    setHistoryBusy(true);

    try {
      const catalogData = await apiRequest<{ items?: unknown[] }>(
        "/api/v1/artifacts?limit=50",
        "",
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
            "",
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
            "",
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
  }, [setError]);

  useEffect(() => {
    if (!user) return;

    const timer = window.setTimeout(() => {
      void loadRunHistory();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [user, loadRunHistory]);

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

    if (!user) {
      setError("Sign in before using the research assistant.");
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
        model?: string;
      } = {
        provider: selectedProvider,
        prompt: assistantPrompt,
      };

      if (selectedModel.trim()) {
        body.model = selectedModel.trim();
      }

      const result = await apiRequest<{
        response: string;
        provider?: string;
        model?: string;
      }>("/api/v1/ai/generate", "", {
        method: "POST",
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

  if (authStatus === "checking" && route !== "/" && route !== "/login" && route !== "/signup") {
    return (
      <main className="pm-public">
        <div className="pm-auth-content">
          <div className="pm-eyebrow">PROMETHEUS</div>
          <h1>Restoring your session…</h1>
          <p>Checking your account before opening the research environment.</p>
        </div>
      </main>
    );
  }

  if (route === "/" || (route !== "/login" && route !== "/signup" && route !== "/setup" && route !== "/settings/providers" && route !== "/workspace")) {
    return (
      <LandingPage
        signedIn={authStatus === "signed-in"}
        onNavigate={navigate}
      />
    );
  }

  if (route === "/login" || route === "/signup") {
    return (
      <AuthPage
        mode={route === "/signup" ? "signup" : "login"}
        error={error}
        busy={authBusy}
        onSubmit={route === "/signup" ? register : login}
        onNavigate={navigate}
      />
    );
  }

  if (route === "/setup" || route === "/settings/providers") {
    if (authStatus !== "signed-in") {
      return null;
    }

    return (
      <ProviderSetupPage
        credentialStatus={credentialStatus}
        credentialBusy={credentialBusy}
        error={error}
        onSaveCredential={saveProviderCredential}
        onDeleteCredential={deleteProviderCredential}
        onContinue={() => navigate("/workspace")}
        onSkip={() => navigate("/workspace")}
      />
    );
  }

  if (route !== "/workspace" || authStatus !== "signed-in" || !user) {
    return null;
  }

  return (
    <ResearchIDE
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      user={user}
      authStatus={authStatus}
      authBusy={authBusy}
      onLogin={login}
      onRegister={register}
      onLogout={logout}
      credentialStatus={credentialStatus}
      credentialBusy={credentialBusy}
      onSaveCredential={saveProviderCredential}
      onDeleteCredential={deleteProviderCredential}
      backendStatus={backendStatus}
      catalog={catalog}
      health={health}
      selectedProvider={selectedProvider}
      onProviderChange={(provider) => setSelectedProvider(provider as ProviderId)}
      selectedModel={selectedModel}
      onModelChange={setSelectedModel}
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


