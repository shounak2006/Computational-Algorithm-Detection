import { useEffect, useState, type ReactNode } from "react"
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  SunMoon,
  X,
} from "lucide-react"
import { Sidebar, type WorkspaceSection } from "./Sidebar"
import { NeuralBackdrop } from "./NeuralBackdrop"

type ThemeName = "obsidian" | "violet" | "daylight"

interface IDELayoutProps {
  activeSection: WorkspaceSection
  onSectionChange: (section: WorkspaceSection) => void
  assistant: ReactNode
  apiConnected: boolean
  children: ReactNode
}

function getInitialTheme(): ThemeName {
  try {
    const stored = window.localStorage.getItem("prometheus_theme")
    if (stored === "violet" || stored === "daylight" || stored === "obsidian") {
      return stored
    }
  } catch {
    // Use the default theme when storage is unavailable.
  }

  return "obsidian"
}

export function IDELayout({
  activeSection,
  onSectionChange,
  assistant,
  apiConnected,
  children,
}: IDELayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("prometheus_sidebar_collapsed") === "true"
    } catch {
      return false
    }
  })
  const [assistantCollapsed, setAssistantCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [theme, setTheme] = useState<ThemeName>(getInitialTheme)
  const [mobileViewport, setMobileViewport] = useState(() => {
    if (typeof window.matchMedia !== "function") return false
    return window.matchMedia("(max-width: 760px)").matches
  })

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return

    const mediaQuery = window.matchMedia("(max-width: 760px)")

    const handleViewportChange = (event: MediaQueryListEvent) => {
      setMobileViewport(event.matches)

      if (!event.matches) {
        setMobileSidebarOpen(false)
      }
    }

    mediaQuery.addEventListener("change", handleViewportChange)

    return () => {
      mediaQuery.removeEventListener("change", handleViewportChange)
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "prometheus_sidebar_collapsed",
        String(sidebarCollapsed),
      )
    } catch {
      // Keep the layout usable when browser storage is unavailable.
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    document.documentElement.dataset.theme = theme

    try {
      window.localStorage.setItem("prometheus_theme", theme)
    } catch {
      // Theme still applies for this session if storage is unavailable.
    }
  }, [theme])

  return (
    <div className="ide-shell">
      {mobileSidebarOpen && (
        <button
          type="button"
          className="ide-mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside className={`ide-sidebar ${sidebarCollapsed ? "is-collapsed" : ""} ${mobileSidebarOpen ? "is-mobile-open" : ""}`}>
        <Sidebar
          activeSection={activeSection}
          onSectionChange={(section) => {
            onSectionChange(section)
            setMobileSidebarOpen(false)
          }}
          collapsed={sidebarCollapsed && !mobileSidebarOpen}
          apiConnected={apiConnected}
        />
      </aside>

      <main className="ide-main">
        <NeuralBackdrop />
        <header className="ide-topbar">
          <div className="ide-topbar-leading">
            <button
              type="button"
              className="ide-icon-button"
              onClick={() => {
                if (window.matchMedia("(max-width: 760px)").matches) {
                  setMobileSidebarOpen((value) => !value)
                } else {
                  setSidebarCollapsed((value) => !value)
                }
              }}
              aria-label={mobileViewport ? (mobileSidebarOpen ? "Close navigation" : "Open navigation") : (sidebarCollapsed ? "Expand navigation" : "Collapse navigation")}
              title={mobileViewport ? (mobileSidebarOpen ? "Close navigation" : "Open navigation") : (sidebarCollapsed ? "Expand navigation" : "Collapse navigation")}
            >
              {mobileViewport && mobileSidebarOpen ? (
                <X size={17} />
              ) : sidebarCollapsed ? (
                <PanelLeftOpen size={17} />
              ) : (
                <PanelLeftClose size={17} />
              )}
            </button>
            <div className="ide-breadcrumb">
              <span className="ide-brand-label">PROMETHEUS</span>
              <span className="ide-breadcrumb-divider">/</span>
              <span className="ide-breadcrumb-current">{activeSection}</span>
            </div>
          </div>

          <div className="ide-topbar-actions">
            <span className="ide-environment-label">
              <span className="ide-status-indicator" />
              Local workspace
            </span>

            <label className="ide-theme-control">
              <SunMoon size={15} />
              <span className="ide-theme-label">Theme</span>
              <select
                aria-label="Workspace theme"
                value={theme}
                onChange={(event) => setTheme(event.target.value as ThemeName)}
              >
                <option value="obsidian">Obsidian</option>
                <option value="violet">Cybernetic Violet</option>
                <option value="daylight">Daylight Lab</option>
              </select>
            </label>

            <button
              type="button"
              className="ide-icon-button ide-assistant-toggle"
              onClick={() => setAssistantCollapsed((value) => !value)}
              aria-label={assistantCollapsed ? "Show AI assistant" : "Hide AI assistant"}
              title={assistantCollapsed ? "Show AI assistant" : "Hide AI assistant"}
            >
              {assistantCollapsed ? <PanelRightOpen size={17} /> : <PanelRightClose size={17} />}
            </button>
          </div>
        </header>

        <div className={`ide-content ${assistantCollapsed ? "assistant-hidden" : ""}`}>
          <section className="ide-workspace" aria-label="Research workspace">
            {children}
          </section>

          {!assistantCollapsed && (
            <aside className="ide-assistant" aria-label="AI research assistant">
              {assistant}
            </aside>
          )}
        </div>
      </main>
    </div>
  )
}