type DiscoveryChartsProps = {
  candidateHistory: unknown;
};

type HistoryPoint = {
  generation: number;
  coverSize: number;
  runtimeMs?: number;
};

function readHistory(value: unknown): HistoryPoint[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item): HistoryPoint[] => {
    if (typeof item !== "object" || item === null) return [];

    const row = item as Record<string, unknown>;
    const generation = row.generation;
    const coverSize = row.cover_size;
    const runtimeMs = row.runtime_ms;

    if (
      typeof generation !== "number" ||
      !Number.isFinite(generation) ||
      typeof coverSize !== "number" ||
      !Number.isFinite(coverSize)
    ) {
      return [];
    }

    return [{
      generation,
      coverSize,
      ...(typeof runtimeMs === "number" && Number.isFinite(runtimeMs)
        ? { runtimeMs }
        : {}),
    }];
  });
}

function MiniLineChart({
  points,
  valueKey,
  label,
}: {
  points: HistoryPoint[];
  valueKey: "coverSize" | "runtimeMs";
  label: string;
}) {
  const values = points.flatMap((point) => {
    const value = point[valueKey];
    return typeof value === "number" ? [value] : [];
  });

  if (values.length === 0) {
    return (
      <div className="discovery-chart-card">
        <h4>{label}</h4>
        <div className="output-placeholder">No recorded values available.</div>
      </div>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const coordinates = points.flatMap((point, index) => {
    const value = point[valueKey];
    if (typeof value !== "number") return [];
    const x = points.length === 1 ? 210 : 24 + (index / (points.length - 1)) * 372;
    const y = 132 - ((value - min) / range) * 104;
    return [`${x},${y}`];
  });

  return (
    <div className="discovery-chart-card">
      <h4>{label}</h4>
      <div className="discovery-chart-summary">
        <strong>{values[values.length - 1]}</strong>
        <span>{points.length} recorded points</span>
      </div>
      <svg viewBox="0 0 420 160" className="discovery-chart-svg" role="img" aria-label={`${label} over generations`}>
        <line x1="24" y1="132" x2="396" y2="132" className="chart-axis" />
        <line x1="24" y1="24" x2="24" y2="132" className="chart-axis" />
        {coordinates.length > 1 && (
          <polyline points={coordinates.join(" ")} className="chart-line" />
        )}
        {coordinates.map((coordinate, index) => {
          const [x, y] = coordinate.split(",");
          return <circle key={index} cx={x} cy={y} r="4" className="chart-point" />;
        })}
        <text x="24" y="151" className="chart-label">
          Generation {points[0]?.generation ?? "—"}
        </text>
        <text x="396" y="151" textAnchor="end" className="chart-label">
          Generation {points[points.length - 1]?.generation ?? "—"}
        </text>
      </svg>
    </div>
  );
}

export function DiscoveryCharts({ candidateHistory }: DiscoveryChartsProps) {
  const points = readHistory(candidateHistory);

  return (
    <section className="discovery-charts">
      <div className="discovery-charts-heading">
        <div>
          <p className="eyebrow">SEARCH ANALYTICS</p>
          <h3>Discovery performance</h3>
        </div>
        <span>{points.length} history records</span>
      </div>
      {points.length === 0 ? (
        <div className="output-placeholder">
          Generation-level metrics will appear here when the API returns candidate history.
        </div>
      ) : (
        <div className="discovery-chart-grid">
          <MiniLineChart points={points} valueKey="coverSize" label="Candidate cover size" />
          <MiniLineChart points={points} valueKey="runtimeMs" label="Candidate runtime (ms)" />
        </div>
      )}
    </section>
  );
}