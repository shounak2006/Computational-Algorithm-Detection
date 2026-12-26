import { describe, expect, it, vi } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Sidebar, type WorkspaceSection } from "./Sidebar"

describe("Sidebar", () => {
  it("renders all eight workspace destinations", () => {
    render(
      <Sidebar
        activeSection="Dashboard"
        onSectionChange={vi.fn()}
        collapsed={false}
      />,
    )

    const navigation = screen.getByRole("navigation", { name: "Main navigation" })

    for (const section of [
      "Dashboard",
      "Problems",
      "Models",
      "Algorithms",
      "Run History",
      "Artifacts",
      "Verification",
      "Settings",
    ]) {
      expect(within(navigation).getByRole("button", { name: section })).toBeInTheDocument()
    }
  })

  it("marks the active section as the current page", () => {
    render(
      <Sidebar
        activeSection="Algorithms"
        onSectionChange={vi.fn()}
        collapsed={false}
      />,
    )

    expect(screen.getByRole("button", { name: "Algorithms" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("button", { name: "Dashboard" })).not.toHaveAttribute("aria-current")
  })

  it("calls the navigation handler with the selected section", async () => {
    const user = userEvent.setup()
    const onSectionChange = vi.fn<(section: WorkspaceSection) => void>()

    render(
      <Sidebar
        activeSection="Dashboard"
        onSectionChange={onSectionChange}
        collapsed={false}
      />,
    )

    await user.click(screen.getByRole("button", { name: "Verification" }))

    expect(onSectionChange).toHaveBeenCalledWith("Verification")
  })

  it("keeps navigation accessible when collapsed", () => {
    render(
      <Sidebar
        activeSection="Dashboard"
        onSectionChange={vi.fn()}
        collapsed
      />,
    )

    expect(screen.getByRole("button", { name: "Problems" })).toBeInTheDocument()
    expect(screen.queryByText("RESEARCH ENVIRONMENT")).not.toBeInTheDocument()
  })
})
