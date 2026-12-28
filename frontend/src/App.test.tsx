import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import App from "./App"

const syntheticProviderKey = "synthetic-provider-test-key"
const csrfToken = "synthetic-csrf-token"

const account = {
  user_id: "user-integration-001",
  email: "researcher@example.test",
  created_at_utc: "2026-12-27T10:00:00Z",
}

const catalogFixture = {
  default_provider: "groq",
  providers: [
    {
      id: "groq",
      configured: true,
      default_model: "llama-3.3-70b-versatile",
      type: "cloud",
      supports_byok: true,
    },
    {
      id: "gemini",
      configured: true,
      default_model: "gemini-2.5-flash",
      type: "cloud",
      supports_byok: true,
    },
    {
      id: "anthropic",
      configured: true,
      default_model: "claude-sonnet",
      type: "cloud",
      supports_byok: true,
    },
  ],
}

const healthFixture = {
  default_provider: "groq",
  providers: [
    { provider: "groq", configured: true, reachable: true, status: "online" },
    { provider: "gemini", configured: false, reachable: false, status: "not_configured" },
    { provider: "anthropic", configured: false, reachable: false, status: "not_configured" },
  ],
}

const discoveryFixture = {
  run_id: "run-integration-001",
  created_at_utc: "2026-12-27T10:00:00Z",
  status: "completed",
  seed: 42,
  problem: {
    problem_type: "minimum_vertex_cover",
    vertices: [0, 1, 2, 3, 4],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [1, 3]],
    directed: false,
  },
  config: { population_size: 8, generations: 2 },
  result: {
    best_candidate: { cover: [0, 2, 4], cover_size: 3 },
    candidate_history: [],
    evaluated_candidate_count: 8,
  },
}

const historicalRunFixture = {
  ...discoveryFixture,
  run_id: "run-historical-001",
  created_at_utc: "2026-12-25T12:00:00Z",
}

let signedIn = false
let includeHistory = false
let configuredCredentials = new Set<string>()

function jsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  } as Response
}

function requestsFor(path: string) {
  return vi.mocked(fetch).mock.calls.filter(
    ([input]) => String(input) === path,
  )
}

function lastRequest(path: string) {
  const requests = requestsFor(path)
  return requests[requests.length - 1]
}

function requestBody(path: string) {
  const request = lastRequest(path)
  expect(request).toBeDefined()
  return JSON.parse(String(request?.[1]?.body ?? "{}"))
}

function requestHeaders(path: string) {
  const request = lastRequest(path)
  expect(request).toBeDefined()
  return new Headers(request?.[1]?.headers)
}

function requestOptions(path: string) {
  const request = lastRequest(path)
  expect(request).toBeDefined()
  return request?.[1]
}

function expectSessionRequest(path: string) {
  expect(requestOptions(path)?.credentials).toBe("include")
  expect(requestHeaders(path).get("X-API-Key")).toBeNull()
}

function expectNoProviderKeyHeaders(path: string) {
  const headers = requestHeaders(path)
  expect(headers.get("X-Groq-API-Key")).toBeNull()
  expect(headers.get("X-Gemini-API-Key")).toBeNull()
  expect(headers.get("X-Anthropic-API-Key")).toBeNull()
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  signedIn = false
  includeHistory = false
  configuredCredentials = new Set()

  document.cookie = "prometheus_csrf=; Max-Age=0; path=/"
  document.cookie = `prometheus_csrf=${csrfToken}; path=/`

  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)

    if (url === "/api/v1/health") {
      return jsonResponse({
        status: "ok",
        service: "PROMETHEUS",
        version: "test",
        environment: "test",
      })
    }

    if (url === "/api/v1/auth/me") {
      return signedIn
        ? jsonResponse({ user: account })
        : jsonResponse({ detail: "Not authenticated" }, 401)
    }

    if (url === "/api/v1/auth/register" || url === "/api/v1/auth/login") {
      signedIn = true
      return jsonResponse({ user: account })
    }

    if (url === "/api/v1/auth/logout") {
      signedIn = false
      return jsonResponse(null, 204)
    }

    if (url === "/api/v1/ai/providers") {
      return jsonResponse(catalogFixture)
    }

    if (url === "/api/v1/ai/health") {
      return jsonResponse(healthFixture)
    }

    if (url === "/api/v1/ai/credentials") {
      return jsonResponse({
        providers: ["groq", "gemini", "anthropic"].map((provider) => ({
          provider,
          configured: configuredCredentials.has(provider),
        })),
      })
    }

    const credentialMatch = url.match(
      /^\/api\/v1\/ai\/credentials\/(groq|gemini|anthropic)$/,
    )

    if (credentialMatch) {
      const provider = credentialMatch[1]
      const method = String(
        vi.mocked(fetch).mock.calls.at(-1)?.[1]?.method ?? "GET",
      ).toUpperCase()

      if (method === "PUT") {
        configuredCredentials.add(provider)
        return jsonResponse({ provider, configured: true })
      }

      if (method === "DELETE") {
        configuredCredentials.delete(provider)
        return jsonResponse({ provider, deleted: true })
      }
    }

    if (url === "/api/v1/artifacts?limit=50") {
      return jsonResponse({
        items: includeHistory
          ? [{
              artifact_id: "artifact-historical-001",
              artifact_type: "discovery_run",
              created_at_utc: "2026-12-25T12:00:00Z",
            }]
          : [],
      })
    }

    if (url === "/api/v1/artifacts/artifact-historical-001") {
      return jsonResponse({
        artifact_id: "artifact-historical-001",
        payload: { run_id: "run-historical-001" },
      })
    }

    if (url === "/api/v1/discovery/runs/run-historical-001") {
      return jsonResponse(historicalRunFixture)
    }

    if (url === "/api/v1/discovery/runs") {
      return jsonResponse(discoveryFixture)
    }

    if (url === "/api/v1/verification/mvc") {
      return jsonResponse({
        valid: true,
        feasible: true,
        cover: [0, 2, 4],
        cover_size: 3,
      })
    }

    if (url === "/api/v1/ai/generate") {
      return jsonResponse({
        provider: "groq",
        model: "llama-3.3-70b-versatile",
        response: "Synthetic integration-test AI response.",
        latency_ms: 10,
        requested_provider: "groq",
        fallback_used: false,
        fallback_reason: null,
      })
    }

    return jsonResponse(
      { detail: `Unexpected test request: ${url}` },
      404,
    )
  })

  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  document.cookie = "prometheus_csrf=; Max-Age=0; path=/"
  vi.unstubAllGlobals()
})

async function registerAccount(user: ReturnType<typeof userEvent.setup>) {
  const entryPoint = await waitFor(() => {
    const createAccountSwitch = screen.queryByRole("button", {
      name: /^Create an account$/i,
    })

    if (createAccountSwitch) {
      return { kind: "switch" as const, button: createAccountSwitch }
    }

    if (screen.queryByLabelText("Email address")) {
      return { kind: "form" as const }
    }

    const landingButton = screen.queryByRole("button", {
      name: /Ignite your research/i,
    })

    if (landingButton) {
      return { kind: "landing" as const, button: landingButton }
    }

    throw new Error("Waiting for the landing page or account form")
  })

  if (entryPoint.kind !== "form") {
    await user.click(entryPoint.button)
  }

  await screen.findByLabelText("Email address")
  await user.type(screen.getByLabelText("Email address"), account.email)
  await user.type(
    screen.getByLabelText("Password"),
    "synthetic-password-123",
  )

  await user.click(
    await screen.findByRole("button", { name: /^Create account$/i }),
  )
  await user.click(
    await screen.findByRole("button", { name: /Skip for now/i }),
  )

  const navigation = await screen.findByRole("navigation", {
    name: "Main navigation",
  })
  await within(navigation).findByRole("button", { name: "Dashboard" })
}
async function signInAccount(user: ReturnType<typeof userEvent.setup>) {
  if (screen.queryByLabelText("Email address") === null) {
    await user.click(
      await screen.findByRole("button", { name: /^Sign in$/i }),
    )
  }

  await screen.findByLabelText("Email address")
  await user.type(screen.getByLabelText("Email address"), account.email)
  await user.type(
    screen.getByLabelText("Password"),
    "synthetic-password-123",
  )

  await user.click(screen.getByRole("button", { name: /^Sign in$/i }))
  await user.click(
    await screen.findByRole("button", { name: /Skip for now/i }),
  )

  const navigation = await screen.findByRole("navigation", {
    name: "Main navigation",
  })
  await within(navigation).findByRole("button", { name: "Dashboard" })
}
describe("PROMETHEUS account-session integration", () => {
  it("starts signed out and does not request provider data before authentication", async () => {
    const user = userEvent.setup()
    render(<App />)

    await waitFor(() => {
      expect(requestsFor("/api/v1/auth/me").length).toBeGreaterThan(0)
    })

    expect(await screen.findByRole("button", { name: /Ignite your research/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /^Sign in$/i })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /^Sign in$/i }))

    expect(await screen.findByLabelText("Email address")).toBeInTheDocument()
    expect(screen.getByLabelText("Password")).toBeInTheDocument()

    expect(requestsFor("/api/v1/ai/providers")).toHaveLength(0)
    expectSessionRequest("/api/v1/auth/me")
  })

  it("registers an account and saves and removes encrypted provider credentials through account endpoints", async () => {
    const user = userEvent.setup()
    render(<App />)

    await registerAccount(user)

    await waitFor(() => {
      expect(requestsFor("/api/v1/ai/providers").length).toBeGreaterThan(0)
      expect(requestsFor("/api/v1/ai/credentials").length).toBeGreaterThan(0)
    })

    const registerPath = "/api/v1/auth/register"
    expect(requestBody(registerPath)).toEqual({
      email: account.email,
      password: "synthetic-password-123",
    })
    expectSessionRequest(registerPath)
    expect(requestHeaders(registerPath).get("X-CSRF-Token")).toBe(csrfToken)

    await user.click(
      within(
        screen.getByRole("navigation", { name: "Main navigation" }),
      ).getByRole("button", { name: /^Models$/i }),
    )

    expect(await screen.findByLabelText("Saved GROQ account credential")).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "ollama" })).not.toBeInTheDocument()

    await user.type(
      screen.getByLabelText("Saved GROQ account credential"),
      syntheticProviderKey,
    )

    await user.click(screen.getByRole("button", { name: "Save credential" }))

    const savePath = "/api/v1/ai/credentials/groq"

    await waitFor(() => {
      expect(requestsFor(savePath).length).toBe(1)
    })

    expect(requestBody(savePath)).toEqual({ api_key: syntheticProviderKey })
    expect(requestHeaders(savePath).get("X-CSRF-Token")).toBe(csrfToken)
    expectSessionRequest(savePath)

    await waitFor(() => {
      expect(screen.getByText(/A credential is saved securely/i)).toBeInTheDocument()
    })

    expect(sessionStorage.getItem("prometheus_api_key")).toBeNull()
    expect(localStorage.getItem("prometheus_api_key")).toBeNull()
    expect(sessionStorage.getItem("provider_api_key")).toBeNull()
    expect(localStorage.getItem("provider_api_key")).toBeNull()

    await user.click(
      screen.getByRole("button", { name: "Remove saved credential" }),
    )

    const deletePath = "/api/v1/ai/credentials/groq"

    await waitFor(() => {
      const calls = requestsFor(deletePath)
      expect(calls.filter(([, options]) => options?.method === "DELETE")).toHaveLength(1)
    })

    expect(requestHeaders(deletePath).get("X-CSRF-Token")).toBe(csrfToken)
    expectSessionRequest(deletePath)
  })

  it("logs in and logs out using the account session", async () => {
    const user = userEvent.setup()
    render(<App />)

    await signInAccount(user)

    expect(requestBody("/api/v1/auth/login")).toEqual({
      email: account.email,
      password: "synthetic-password-123",
    })
    expect(requestHeaders("/api/v1/auth/login").get("X-CSRF-Token")).toBe(csrfToken)
    expectSessionRequest("/api/v1/auth/login")

    await user.click(
      within(
        screen.getByRole("navigation", { name: "Main navigation" }),
      ).getByRole("button", { name: /^Settings$/i }),
    )

    await user.click(screen.getByRole("button", { name: "Sign out" }))

    await waitFor(() => {
      expect(requestsFor("/api/v1/auth/logout")).toHaveLength(1)
      expect(screen.getAllByRole("button", { name: "Get started" }).length).toBeGreaterThan(0)
    })

    expect(requestHeaders("/api/v1/auth/logout").get("X-CSRF-Token")).toBe(csrfToken)
    expectSessionRequest("/api/v1/auth/logout")
  })

  it("submits discovery and verification requests through the authenticated session", async () => {
    const user = userEvent.setup()
    render(<App />)
    await registerAccount(user)

    await user.click(
      within(
        screen.getByRole("navigation", { name: "Main navigation" }),
      ).getByRole("button", { name: /^Problems$/i }),
    )

    await user.click(screen.getByRole("button", { name: /Run discovery/i }))

    await waitFor(() => {
      expect(requestsFor("/api/v1/discovery/runs")).toHaveLength(1)
    })

    expect(requestBody("/api/v1/discovery/runs")).toEqual({
      problem: {
        problem_type: "minimum_vertex_cover",
        vertices: [0, 1, 2, 3, 4],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [1, 3]],
        directed: false,
      },
      population_size: 8,
      generations: 2,
      seed: 42,
    })

    expect(requestHeaders("/api/v1/discovery/runs").get("X-CSRF-Token")).toBe(csrfToken)
    expectSessionRequest("/api/v1/discovery/runs")

    await user.click(
      within(
        screen.getByRole("navigation", { name: "Main navigation" }),
      ).getByRole("button", { name: /^Verification$/i }),
    )

    await user.click(screen.getByRole("button", { name: /Verify cover/i }))

    await waitFor(() => {
      expect(requestsFor("/api/v1/verification/mvc")).toHaveLength(1)
    })

    const verificationBody = requestBody("/api/v1/verification/mvc")
    expect(verificationBody.problem.problem_type).toBe("minimum_vertex_cover")
    expect(verificationBody.cover).toEqual([0, 2, 4])
    expect(requestHeaders("/api/v1/verification/mvc").get("X-CSRF-Token")).toBe(csrfToken)
    expectSessionRequest("/api/v1/verification/mvc")
  })

  it("generates AI responses without sending provider credentials in headers or body", async () => {
    const user = userEvent.setup()
    render(<App />)
    await registerAccount(user)

    await user.click(
      within(
        screen.getByRole("navigation", { name: "Main navigation" }),
      ).getByRole("button", { name: /^Models$/i }),
    )

    await user.type(
      screen.getByLabelText("Prompt"),
      " Explain the current graph",
    )

    await user.click(screen.getByRole("button", { name: /Generate response/i }))

    await waitFor(() => {
      expect(requestsFor("/api/v1/ai/generate")).toHaveLength(1)
    })

    const body = requestBody("/api/v1/ai/generate")
    expect(body.provider).toBe("groq")
    expect(body.prompt).toContain("Explain the current graph")
    expect(body).not.toHaveProperty("fallback_enabled")
    expect(body).not.toHaveProperty("api_key")
    expect(body).not.toHaveProperty("provider_api_key")

    expectSessionRequest("/api/v1/ai/generate")
    expectNoProviderKeyHeaders("/api/v1/ai/generate")

    expect(
      await screen.findByText("Synthetic integration-test AI response."),
    ).toBeInTheDocument()
  })

  it("loads stored discovery artifacts for the authenticated account", async () => {
    includeHistory = true

    const user = userEvent.setup()
    render(<App />)
    await registerAccount(user)
    await user.click(
      within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole(
        "button",
        { name: "Run History" },
      ),
    )

    expect(
      await screen.findByRole("button", { name: /run-historical-001/i }),
    ).toBeInTheDocument()

    await waitFor(() => {
      expect(requestsFor("/api/v1/artifacts/artifact-historical-001")).toHaveLength(1)
      expect(requestsFor("/api/v1/discovery/runs/run-historical-001")).toHaveLength(1)
    })

    expectSessionRequest("/api/v1/artifacts?limit=50")
  })

  it("sends assistant messages through the authenticated cloud provider without API-key headers", async () => {
    const user = userEvent.setup()
    render(<App />)
    await registerAccount(user)

    const composer = screen.getByRole("textbox", {
      name: "Message the research assistant",
    })

    await user.type(composer, "Explain the current graph")
    await user.click(screen.getByRole("button", { name: "Send message" }))

    await waitFor(() => {
      expect(requestsFor("/api/v1/ai/generate")).toHaveLength(1)
    })

    const body = requestBody("/api/v1/ai/generate")

    expect(body.provider).toBe("groq")
    expect(body.prompt).toContain("PROMETHEUS computational research assistant")
    expect(body.prompt).toContain("No discovery run is currently selected.")
    expect(body.prompt).toContain("USER: Explain the current graph")
    expect(body).not.toHaveProperty("fallback_enabled")

    expectSessionRequest("/api/v1/ai/generate")
    expectNoProviderKeyHeaders("/api/v1/ai/generate")

    expect(
      await screen.findByText("Synthetic integration-test AI response."),
    ).toBeInTheDocument()
  })
})