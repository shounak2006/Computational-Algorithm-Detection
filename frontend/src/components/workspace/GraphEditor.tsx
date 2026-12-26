import { useEffect, useMemo, useRef, useState } from "react";

type GraphEditorProps = {
  verticesText: string;
  edgesText: string;
  coverText: string;
  onVerticesChange: (value: string) => void;
  onEdgesChange: (value: string) => void;
  onCoverChange: (value: string) => void;
};

export function GraphEditor({
  verticesText,
  edgesText,
  coverText,
  onVerticesChange,
  onEdgesChange,
  onCoverChange,
}: GraphEditorProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<number | null>(null);

  const graph = useMemo(() => {
    const vertices = verticesText
      .split(/[,\s]+/)
      .filter(Boolean)
      .map(Number)
      .filter(Number.isSafeInteger);

    const edges: [number, number][] = [];
    const parts = edgesText
      .split(/[;\n]+|,\s*(?=-?\d+\s*[-,])/)
      .map((part) => part.trim())
      .filter(Boolean);

    for (const part of parts) {
      const match = part.match(/^\(?\s*(-?\d+)\s*[-,]\s*(-?\d+)\s*\)?$/);
      if (match) edges.push([Number(match[1]), Number(match[2])]);
    }

    return { vertices, edges };
  }, [verticesText, edgesText]);

  const selected = useMemo(
    () => new Set(
      coverText.split(/[,\s]+/).filter(Boolean).map(Number)
        .filter(Number.isSafeInteger),
    ),
    [coverText],
  );

  const degrees = useMemo(() => {
    const result = new Map<number, number>();
    graph.vertices.forEach((vertex) => result.set(vertex, 0));

    graph.edges.forEach(([u, v]) => {
      if (result.has(u)) result.set(u, (result.get(u) ?? 0) + 1);
      if (result.has(v)) result.set(v, (result.get(v) ?? 0) + 1);
    });

    return result;
  }, [graph]);

  const positions = useMemo(() => {
    const count = graph.vertices.length;
    const radius = Math.min(145, Math.max(48, 38 + count * 9));

    return new Map(
      graph.vertices.map((vertex, index) => {
        const angle = (2 * Math.PI * index) / Math.max(count, 1) - Math.PI / 2;
        return [
          vertex,
          {
            x: 210 + radius * Math.cos(angle),
            y: 175 + radius * Math.sin(angle),
          },
        ];
      }),
    );
  }, [graph.vertices]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const smallScreen = window.matchMedia("(max-width: 760px)");

    const reset = () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      stage.style.transform = "rotateX(0deg) rotateY(0deg)";
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (reducedMotion.matches || smallScreen.matches) return;

      const bounds = stage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      const rotateY = (x - 0.5) * 12;
      const rotateX = (0.5 - y) * 12;

      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
      }

      frameRef.current = window.requestAnimationFrame(() => {
        stage.style.transform =
          `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
        frameRef.current = null;
      });
    };

    const handlePointerLeave = () => reset();
    const handleMotionChange = () => {
      if (reducedMotion.matches || smallScreen.matches) reset();
    };

    stage.addEventListener("pointermove", handlePointerMove);
    stage.addEventListener("pointerleave", handlePointerLeave);
    reducedMotion.addEventListener("change", handleMotionChange);
    smallScreen.addEventListener("change", handleMotionChange);

    handleMotionChange();

    return () => {
      stage.removeEventListener("pointermove", handlePointerMove);
      stage.removeEventListener("pointerleave", handlePointerLeave);
      reducedMotion.removeEventListener("change", handleMotionChange);
      smallScreen.removeEventListener("change", handleMotionChange);
      reset();
    };
  }, []);

  return (
    <section className="graph-editor-panel">
      <div className="graph-editor-heading">
        <div>
          <p className="eyebrow">PROBLEM MODEL</p>
          <h3>Graph editor</h3>
          <p className="text-sm text-zinc-500">
            Define vertices and undirected edges for the MVC instance.
          </p>
        </div>
        <div className="graph-editor-counts">
          <span>{graph.vertices.length} vertices</span>
          <span>{graph.edges.length} edges</span>
        </div>
      </div>

      <div className="graph-editor-grid">
        <div className="graph-editor-inputs">
          <label className="field-label">
            Vertices
            <textarea
              className="field-input graph-editor-textarea"
              value={verticesText}
              onChange={(event) => onVerticesChange(event.target.value)}
              spellCheck={false}
              aria-label="Graph vertices"
            />
          </label>

          <label className="field-label">
            Edges
            <textarea
              className="field-input graph-editor-textarea"
              value={edgesText}
              onChange={(event) => onEdgesChange(event.target.value)}
              spellCheck={false}
              aria-label="Graph edges"
            />
          </label>

          <label className="field-label">
            Highlight cover vertices
            <input
              className="field-input"
              value={coverText}
              onChange={(event) => onCoverChange(event.target.value)}
              aria-label="Vertex cover"
            />
          </label>

          <p className="text-xs text-zinc-500">
            Separate vertices with commas. Enter edges as 0-1, 1-2.
          </p>
        </div>

        <div className="graph-visualization">
          <div className="graph-visualization-label">
            <span>SPATIAL INSTANCE VIEW</span>
            <span className="graph-legend">
              <i className="graph-legend-node" /> Vertex
              <i className="graph-legend-node graph-legend-selected" /> Cover
            </span>
          </div>

          {graph.vertices.length === 0 ? (
            <div className="output-placeholder">
              Enter vertices to preview the graph.
            </div>
          ) : (
            <div className="graph-stage-perspective">
              <div className="graph-stage" ref={stageRef}>
                <div className="graph-depth-plane graph-depth-plane-back" />
                <div className="graph-depth-plane graph-depth-plane-middle" />
                <div className="graph-depth-plane graph-depth-plane-front" />

                <svg
                  viewBox="0 0 420 350"
                  role="img"
                  aria-label="Interactive graph preview with vertex degrees and highlighted cover vertices"
                  className="graph-svg graph-svg-spatial"
                >
                  <defs>
                    <filter id="graph-cover-glow" x="-100%" y="-100%" width="300%" height="300%">
                      <feGaussianBlur stdDeviation="5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {graph.edges.map(([u, v], index) => {
                    const a = positions.get(u);
                    const b = positions.get(v);
                    if (!a || !b) return null;

                    const isHovered = hoveredEdge === index;
                    const isCovered = selected.has(u) || selected.has(v);

                    return (
                      <g key={`${u}-${v}-${index}`}>
                        <line
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          className={[
                            "graph-edge",
                            isCovered ? "graph-edge-covered" : "",
                            isHovered ? "graph-edge-hovered" : "",
                          ].filter(Boolean).join(" ")}
                        />
                        <line
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          className="graph-edge-hit-area"
                          onPointerEnter={() => setHoveredEdge(index)}
                          onPointerLeave={() => setHoveredEdge(null)}
                          aria-label={`Edge ${u} to ${v}`}
                        />
                      </g>
                    );
                  })}

                  {graph.vertices.map((vertex) => {
                    const point = positions.get(vertex);
                    if (!point) return null;

                    const isSelected = selected.has(vertex);
                    const degree = degrees.get(vertex) ?? 0;

                    return (
                      <g
                        key={vertex}
                        className={isSelected ? "graph-vertex graph-vertex-selected" : "graph-vertex"}
                      >
                        {isSelected && (
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r="27"
                            className="graph-node-halo"
                            filter="url(#graph-cover-glow)"
                          />
                        )}

                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="17"
                          className={isSelected ? "graph-node graph-node-selected" : "graph-node"}
                        />

                        <text
                          x={point.x}
                          y={point.y + 4}
                          textAnchor="middle"
                          className="graph-node-label"
                        >
                          {vertex}
                        </text>

                        <g className="graph-degree-badge">
                          <circle cx={point.x + 20} cy={point.y - 19} r="9" />
                          <text
                            x={point.x + 20}
                            y={point.y - 16}
                            textAnchor="middle"
                          >
                            {degree}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          <div className="graph-stage-footer">
            <span>Degree badges show incident edges</span>
            <span>{selected.size} highlighted cover vertices</span>
          </div>
        </div>
      </div>
    </section>
  );
}