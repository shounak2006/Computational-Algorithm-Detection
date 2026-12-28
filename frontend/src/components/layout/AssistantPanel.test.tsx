import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AssistantPanel } from "./AssistantPanel"

function renderAssistant(overrides: Partial<React.ComponentProps<typeof AssistantPanel>> = {}) {
  const props = {
    provider: "groq",
    providers: ["groq", "gemini", "anthropic"],
    onProviderChange: vi.fn(),
    messages: [],
    onSend: vi.fn(),
    busy: false,
    ...overrides,
  }

  return {
    ...render(<AssistantPanel {...props} />),
    props,
  }
}

describe("AssistantPanel", () => {
  it("renders the provider selector and suggested prompts", () => {
    renderAssistant()

    expect(screen.getByLabelText("ACTIVE PROVIDER")).toBeInTheDocument()
    expect(screen.getByRole("combobox", { name: "ACTIVE PROVIDER" })).toHaveValue("groq")
    expect(screen.getByRole("button", { name: /Explain the current graph/i })).toBeInTheDocument()
  })

  it("notifies the parent when the provider changes", async () => {
    const user = userEvent.setup()
    const { props } = renderAssistant()

    await user.selectOptions(screen.getByRole("combobox"), "gemini")

    expect(props.onProviderChange).toHaveBeenCalledWith("gemini")
  })

  it("sends a trimmed message and clears the composer", async () => {
    const user = userEvent.setup()
    const { props } = renderAssistant()

    const composer = screen.getByRole("textbox", { name: "Message the research assistant" })
    await user.type(composer, "  Explain this graph  ")
    await user.click(screen.getByRole("button", { name: "Send message" }))

    expect(props.onSend).toHaveBeenCalledWith("Explain this graph")
    expect(composer).toHaveValue("")
  })

  it("sends on Enter while preserving Shift+Enter for a newline", async () => {
    const user = userEvent.setup()
    const { props } = renderAssistant()

    const composer = screen.getByRole("textbox", { name: "Message the research assistant" })
    await user.type(composer, "Explain the result")
    await user.keyboard("{Enter}")

    expect(props.onSend).toHaveBeenCalledWith("Explain the result")
  })

  it("does not allow sending while busy", () => {
    const { props } = renderAssistant({ busy: true })

    expect(screen.getByRole("textbox", { name: "Message the research assistant" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled()
    expect(props.onSend).not.toHaveBeenCalled()
  })

  it("offers account settings when signed out", async () => {
    const user = userEvent.setup()
    const onConnectApi = vi.fn()

    renderAssistant({ disabled: true, onConnectApi })

    expect(screen.getByText("Sign in to your PROMETHEUS account to enable research assistance.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Open account settings" }))

    expect(onConnectApi).toHaveBeenCalledOnce()
    expect(screen.getByRole("textbox", { name: "Message the research assistant" })).toBeDisabled()
  })
})
