import type { WorkspaceSection } from "../layout/Sidebar";

type WorkspaceTabsProps = {
  activeSection: WorkspaceSection;
  onSectionChange: (section: WorkspaceSection) => void;
  runAvailable: boolean;
};

const tabs: WorkspaceSection[] = [
  "Dashboard",
  "Problems",
  "Models",
  "Algorithms",
  "Run History",
  "Artifacts",
  "Verification",
  "Settings",
];

export function WorkspaceTabs({
  activeSection,
  onSectionChange,
  runAvailable,
}: WorkspaceTabsProps) {
  return (
    <nav className="workspace-tabs" aria-label="Workspace views">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          className={`workspace-tab ${activeSection === tab ? "workspace-tab-active" : ""}`}
          onClick={() => onSectionChange(tab)}
        >
          {tab}
          {tab === "Algorithms" && runAvailable && (
            <span className="workspace-tab-indicator" aria-label="Run available" />
          )}
        </button>
      ))}
    </nav>
  );
}