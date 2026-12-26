import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import App from "./App"

const testApiKey = "synthetic-integration-test-key"

const catalogFixture = {
  default_provider: "ollama",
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
      configured: false,
      default_model: "claude-sonnet",
      type: "cloud",
      supports_byok: true,
    },
    {
      id: "ollama",
      configured: true,
      default_model: "llama3.2",
      type: "local",
      supports_byok: false,
    },
  ],
}

const healthFixture = {
  default_provider: "ollama",
  providers: [
    {
      provider: "groq",
      configured: true,
      reachable: true,
      status: "online",
    },
    {
      provider: "gemini",
      configured: true,
      reachable: true,
      status: "online",
    },
    {
      provider: "anthropic",
      configured: false,
      reachable: false,
      status: "not_configured",
    },
    {
      provider: "ollama",
      configured: true,
      reachable: true,
      status: "online",
    },
  ],
}

const discoveryFixture = {
  run_id: "run-integration-001",
  created_at_utc: "2026-12-26T12:00:00Z",
  status: "completed",
  seed: 42,
  problem: {
    problem_type: "minimum_vertex_cover",
    vertices: [0, 1, 2, 3, 4],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [1, 3]],
    directed: false,
  },
  config: {
    population_size: 8,
    generations: 2,
  },
  result: {
    best_candidate: {
      cover: [0, 2, 4],
      cover_size: 3,
    },
    candidate_history: [],
    evaluated_candidate_count: 8,
  },
}

const historicalRunFixture = {
  ...discoveryFixture,
  run_id: "run-historical-001",
  created_at_utc: "2026-12-25T12:00:00Z",
}

let includeHistory = false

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

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  includeHistory = false

  const fetchMock = vi.fn(
    async (input: RequestInfo | URL) => {
      const url = String(input)

      if (url === "/api/v1/health") {
        return jsonResponse({
          status: "ok",
          service: "PROMETHEUS",
          version: "test",
          environment: "test",
        })
      }

      if (url === "/api/v1/ai/providers") {
        return jsonResponse(catalogFixture)
      }

      if (url === "/api/v1/ai/health") {
        return jsonResponse(healthFixture)
      }

      if (url === "/api/v1/artifacts?limit=50") {
        return jsonResponse({
          items: includeHistory
            ? [
                {
                  artifact_id: "artifact-historical-001",
                  artifact_type: "discovery_run",
                  created_at_utc: "2026-12-25T12:00:00Z",
                },
              ]
            : [],
        })
      }

      if (url === "/api/v1/artifacts/artifact-historical-001") {
        return jsonResponse({
          artifact_id: "artifact-historical-001",
          payload: {
            run_id: "run-historical-001",
          },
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
    },
  )

  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe("PROMETHEUS App integration", () => {
  it("saves and clears API keys using the explicit remember preference", async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: /^Settings$/i }),
    )

    const apiKeyInput = screen.getByLabelText("PROMETHEUS API key")

    await user.type(apiKeyInput, `  ${testApiKey}  `)

    await user.click(
      screen.getByRole("checkbox", {
        name: /remember key on this device/i,
      }),
    )

    await user.click(
      screen.getByRole("button", { name: "Save API key" }),
    )

    await waitFor(() => {
      expect(sessionStorage.getItem("prometheus_api_key")).toBe(testApiKey)
      expect(localStorage.getItem("prometheus_api_key")).toBe(testApiKey)
      expect(localStorage.getItem("prometheus_remember_api_key")).toBe("true")
    })

    await user.click(
      screen.getByRole("button", { name: "Clear key" }),
    )

    expect(sessionStorage.getItem("prometheus_api_key")).toBeNull()
    expect(localStorage.getItem("prometheus_api_key")).toBeNull()
    expect(localStorage.getItem("prometheus_remember_api_key")).toBeNull()
    expect(apiKeyInput).toHaveValue("")
  })

  it("submits discovery and verification requests with the expected payloads", async () => {
    sessionStorage.setItem("prometheus_api_key", testApiKey)

    const user = userEvent.setup()
    render(<App />)

    await user.click(
      within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: /^Problems$/i }),
    )

    await user.click(
      screen.getByRole("button", { name: /Run discovery/i }),
    )

    await waitFor(() => {
      expect(requestsFor("/api/v1/discovery/runs").length).toBe(1)
    })

    const discoveryBody = requestBody("/api/v1/discovery/runs")

    expect(discoveryBody).toEqual({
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

    expect(
      requestHeaders("/api/v1/discovery/runs").get("X-API-Key"),
    ).toBe(testApiKey)

    await user.click(
      within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: /^Verification$/i }),
    )

    await user.click(
      screen.getByRole("button", { name: /Verify cover/i }),
    )

    await waitFor(() => {
      expect(requestsFor("/api/v1/verification/mvc").length).toBe(1)
    })

    const verificationBody = requestBody("/api/v1/verification/mvc")

    expect(verificationBody.problem.problem_type).toBe("minimum_vertex_cover")
    expect(verificationBody.cover).toEqual([0, 2, 4])
    expect(
      requestHeaders("/api/v1/verification/mvc").get("X-API-Key"),
    ).toBe(testApiKey)
  })

  it("sends AI generation through the selected provider with its BYOK header", async () => {
    sessionStorage.setItem("prometheus_api_key", testApiKey)

    const user = userEvent.setup()
    render(<App />)

    await user.click(
      within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: /^Models$/i }),
    )

    await screen.findByRole("option", { name: "groq" })

    await user.selectOptions(
      screen.getByLabelText("Provider"),
      "groq",
    )

    await user.type(
      screen.getByPlaceholderText("Enter provider key for this request"),
      "synthetic-provider-test-key",
    )

    await user.click(
      screen.getByRole("button", { name: /Generate response/i }),
    )

    await waitFor(() => {
      expect(requestsFor("/api/v1/ai/generate").length).toBe(1)
    })

    const body = requestBody("/api/v1/ai/generate")
    const headers = requestHeaders("/api/v1/ai/generate")

    expect(body.provider).toBe("groq")
    expect(body.fallback_enabled).toBe(true)
    expect(body.prompt).toContain("Minimum Vertex Cover")
    expect(headers.get("X-API-Key")).toBe(testApiKey)
    expect(headers.get("X-Groq-API-Key")).toBe(
      "synthetic-provider-test-key",
    )

    expect(
      await screen.findByText("Synthetic integration-test AI response."),
    ).toBeInTheDocument()
  })

  it("loads stored discovery artifacts and resolves their historical runs", async () => {
    sessionStorage.setItem("prometheus_api_key", testApiKey)
    includeHistory = true

    render(<App />)

    expect(
      await screen.findByRole("button", {
        name: /run-historical-001/i,
      }),
    ).toBeInTheDocument()

    await waitFor(() => {
      expect(
        requestsFor("/api/v1/artifacts/artifact-historical-001").length,
      ).toBe(1)

      expect(
        requestsFor("/api/v1/discovery/runs/run-historical-001").length,
      ).toBe(1)
    })
  })

  it("sends assistant messages with the selected run context and conversation", async () => {
    sessionStorage.setItem("prometheus_api_key", testApiKey)

    const user = userEvent.setup()
    render(<App />)

    const composer = screen.getByRole("textbox", {
      name: "Message the research assistant",
    })

    await user.type(composer, "Explain the current graph")
    await user.click(
      screen.getByRole("button", { name: "Send message" }),
    )

    await waitFor(() => {
      expect(requestsFor("/api/v1/ai/generate").length).toBe(1)
    })

    const body = requestBody("/api/v1/ai/generate")

    expect(body.provider).toBe("ollama")
    expect(body.prompt).toContain("PROMETHEUS computational research assistant")
    expect(body.prompt).toContain("No discovery run is currently selected.")
    expect(body.prompt).toContain("USER: Explain the current graph")

    expect(
      requestHeaders("/api/v1/ai/generate").get("X-API-Key"),
    ).toBe(testApiKey)

    expect(
      await screen.findByText("Synthetic integration-test AI response."),
    ).toBeInTheDocument()
  })
})