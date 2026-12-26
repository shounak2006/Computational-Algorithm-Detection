import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { WorkspaceTabs } from "./WorkspaceTabs"
import type { WorkspaceSection } from "../layout/Sidebar"

describe("WorkspaceTabs", () => {
  it("renders all eight workspace destinations", () => {
    render(
      <WorkspaceTabs
        activeSection="Dashboard"
        onSectionChange={vi.fn()}
        runAvailable={false}
      />,
    )

    const navigation = screen.getByRole("navigation", { name: "Workspace views" })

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

    expect(within(navigation).getAllByRole("button")).toHaveLength(8)
  })

  it("applies active styling to the selected workspace section", () => {
    render(
      <WorkspaceTabs
        activeSection="Algorithms"
        onSectionChange={vi.fn()}
        runAvailable={false}
      />,
    )

    const activeTab = screen.getByRole("button", { name: "Algorithms" })
    const inactiveTab = screen.getByRole("button", { name: "Dashboard" })

    expect(activeTab).toHaveClass("workspace-tab-active")
    expect(inactiveTab).not.toHaveClass("workspace-tab-active")
  })

  it("notifies the parent when a workspace destination is selected", () => {
    const onSectionChange = vi.fn<(section: WorkspaceSection) => void>()

    render(
      <WorkspaceTabs
        activeSection="Dashboard"
        onSectionChange={onSectionChange}
        runAvailable={false}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: "Verification" }))

    expect(onSectionChange).toHaveBeenCalledWith("Verification")
  })

  it("shows the run-available indicator only when a run exists", () => {
    const { container, rerender } = render(
      <WorkspaceTabs
        activeSection="Algorithms"
        onSectionChange={vi.fn()}
        runAvailable={false}
      />,
    )

    expect(container.querySelector(".workspace-tab-indicator")).toBeNull()

    rerender(
      <WorkspaceTabs
        activeSection="Algorithms"
        onSectionChange={vi.fn()}
        runAvailable={true}
      />,
    )

    expect(screen.getByLabelText("Run available")).toBeInTheDocument()
  })
})