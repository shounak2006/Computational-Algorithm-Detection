import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { GraphEditor } from "./GraphEditor"

function renderGraph(overrides: Partial<React.ComponentProps<typeof GraphEditor>> = {}) {
  const props = {
    verticesText: "1, 2, 3",
    edgesText: "1-2, 2-3",
    coverText: "2",
    onVerticesChange: vi.fn(),
    onEdgesChange: vi.fn(),
    onCoverChange: vi.fn(),
    ...overrides,
  }

  return { ...render(<GraphEditor {...props} />), props }
}

describe("GraphEditor", () => {
  it("parses vertices and edges and displays their counts", () => {
    renderGraph()

    expect(screen.getByText("3 vertices")).toBeInTheDocument()
    expect(screen.getByText("2 edges")).toBeInTheDocument()
    expect(screen.getByRole("img", { name: /interactive graph preview/i })).toBeInTheDocument()
  })

  it("renders an empty-state message when no vertices are provided", () => {
    renderGraph({ verticesText: "", edgesText: "" })

    expect(screen.getByText("Enter vertices to preview the graph.")).toBeInTheDocument()
    expect(screen.getByText("0 vertices")).toBeInTheDocument()
    expect(screen.getByText("0 edges")).toBeInTheDocument()
    expect(screen.queryByRole("img", { name: /interactive graph preview/i })).not.toBeInTheDocument()
  })

  it("highlights selected cover vertices and their incident edges", () => {
    const { container } = renderGraph({ coverText: "2" })

    expect(container.querySelectorAll(".graph-vertex-selected")).toHaveLength(1)
    expect(container.querySelector(".graph-vertex-selected .graph-node-selected")).not.toBeNull()
    expect(container.querySelectorAll(".graph-edge-covered")).toHaveLength(2)
    expect(screen.getByText("1 highlighted cover vertices")).toBeInTheDocument()
  })

  it("renders degree badges for each vertex", () => {
    const { container } = renderGraph()

    const degreeLabels = container.querySelectorAll(".graph-degree-badge text")

    expect(degreeLabels).toHaveLength(3)
    expect(Array.from(degreeLabels).map((node) => node.textContent)).toEqual(["1", "2", "1"])
  })

  it("forwards controlled input changes to their callbacks", () => {
    const { props } = renderGraph()

    fireEvent.change(screen.getByRole("textbox", { name: "Graph vertices" }), {
      target: { value: "4, 5, 6" },
    })
    fireEvent.change(screen.getByRole("textbox", { name: "Graph edges" }), {
      target: { value: "4-5, 5-6" },
    })
    fireEvent.change(screen.getByRole("textbox", { name: "Vertex cover" }), {
      target: { value: "5" },
    })

    expect(props.onVerticesChange).toHaveBeenCalledWith("4, 5, 6")
    expect(props.onEdgesChange).toHaveBeenCalledWith("4-5, 5-6")
    expect(props.onCoverChange).toHaveBeenCalledWith("5")
  })
})