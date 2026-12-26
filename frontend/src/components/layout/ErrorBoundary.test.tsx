import { afterEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import ErrorBoundary from "./ErrorBoundary"

function BrokenChild(): never {
  throw new Error("Intentional test render failure")
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("ErrorBoundary", () => {
  it("renders its children when no error occurs", () => {
    render(
      <ErrorBoundary>
        <p>Workspace loaded</p>
      </ErrorBoundary>,
    )

    expect(screen.getByText("Workspace loaded")).toBeInTheDocument()
  })

  it("shows the recovery screen when a child throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined)

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>,
    )

    expect(screen.getByRole("alert")).toBeInTheDocument()
    expect(screen.getByText("The workspace encountered an error")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reload workspace" })).toBeInTheDocument()
  })
})
