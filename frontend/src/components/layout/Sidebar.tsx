import {
  Activity,
  Boxes,
  BrainCircuit,

  Clock3,
  Database,
  LayoutDashboard,
  Network,
  Settings2,
  ShieldCheck,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

export type WorkspaceSection =
  | "Dashboard"
  | "Problems"
  | "Models"
  | "Algorithms"
  | "Run History"
  | "Artifacts"
  | "Verification"
  | "Settings"

interface NavigationItem {
  label: WorkspaceSection
  icon: LucideIcon
  group: "workspace" | "research" | "system"
}

const navigationItems: NavigationItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, group: "workspace" },
  { label: "Problems", icon: Network, group: "workspace" },
  { label: "Models", icon: BrainCircuit, group: "workspace" },
  { label: "Algorithms", icon: Boxes, group: "research" },
  { label: "Run History", icon: Clock3, group: "research" },
  { label: "Artifacts", icon: Database, group: "research" },
  { label: "Verification", icon: ShieldCheck, group: "research" },
  { label: "Settings", icon: Settings2, group: "system" },
]

interface SidebarProps {
  activeSection: WorkspaceSection
  onSectionChange: (section: WorkspaceSection) => void
  collapsed: boolean
  apiConnected?: boolean
}

export function Sidebar({
  activeSection,
  onSectionChange,
  collapsed,
  apiConnected = false,
}: SidebarProps) {
  const groups: Array<{ id: NavigationItem["group"]; label: string }> = [
    { id: "workspace", label: "WORKSPACE" },
    { id: "research", label: "RESEARCH" },
    { id: "system", label: "SYSTEM" },
  ]

  return (
    <div className="ide-sidebar-inner">
      <div className="ide-sidebar-brand">
        <div className="ide-logo-mark">
          <Activity size={19} strokeWidth={2.2} />
        </div>
        {!collapsed && (
          <div className="ide-brand-copy">
            <span className="ide-brand-name">PROMETHEUS</span>
            <span className="ide-brand-version">RESEARCH ENVIRONMENT</span>
          </div>
        )}
      </div>

      <nav className="ide-navigation" aria-label="Main navigation">
        {groups.map((group) => {
          const items = navigationItems.filter((item) => item.group === group.id)

          return (
            <div className="ide-nav-group" key={group.id}>
              {!collapsed && <div className="ide-nav-heading">{group.label}</div>}
              {items.map((item) => {
                const Icon = item.icon
                const selected = activeSection === item.label

                return (
                  <button
                    key={item.label}
                    type="button"
                    className={`ide-nav-item ${selected ? "is-active" : ""}`}
                    onClick={() => onSectionChange(item.label)}
                    aria-current={selected ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={17} strokeWidth={1.8} />
                    {!collapsed && <span>{item.label}</span>}
                    {selected && <span className="ide-nav-active-mark" />}
                  </button>
                )
              })}
            </div>
          )
        })}
      </nav>

      {!collapsed && (
        <div
          className={`ide-connection-card ${apiConnected ? "is-connected" : "is-disconnected"}`}
          role="status"
          aria-live="polite"
        >
          <div className="ide-connection-card-top">
            <span className="ide-connection-indicator" />
            <span className="ide-connection-card-label">SYSTEM CONNECTION</span>
          </div>
          <div className="ide-connection-card-status">
            {apiConnected ? "API connected" : "API disconnected"}
          </div>
          <div className="ide-connection-card-detail">
            {apiConnected
              ? "Provider catalog authenticated"
              : "Connect an API key in Settings"}
          </div>
        </div>
      )}
    </div>
  )
}