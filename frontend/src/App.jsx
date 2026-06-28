import React, { useState, useEffect } from "react";
import { 
  Terminal, ShieldAlert, Layers, Sparkles, History, 
  HelpCircle, Settings, LogOut, CheckCircle2, ShieldCheck, HeartPulse
} from "lucide-react";
import { apiService } from "./services/api";
import Dashboard from "./components/Dashboard";
import IncidentDetail from "./components/IncidentDetail";
import IngestionSimulator from "./components/IngestionSimulator";

export default function App() {
  const [view, setView] = useState("dashboard"); // dashboard, simulator, detail
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load initial data
  useEffect(() => {
    async function loadData() {
      try {
        const incData = await apiService.getIncidents();
        const histData = await apiService.getHistoricalIncidents();
        setIncidents(incData);
        setHistory(histData);
      } catch (err) {
        console.error("Failed to load initial data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSelectIncident = (id) => {
    setSelectedIncidentId(id);
    setView("detail");
  };

  const handleIncidentResolved = (updatedIncident) => {
    // Update local state list
    setIncidents(prev => prev.map(inc => inc.id === updatedIncident.id ? updatedIncident : inc));
    
    // Refresh history
    apiService.getHistoricalIncidents().then(hist => setHistory(hist));
  };

  const handleIngestIncident = async (title, service, severity, description, logs) => {
    const newInc = await apiService.ingestIncident(title, service, severity, description, logs);
    
    // Refresh lists
    const incList = await apiService.getIncidents();
    setIncidents(incList);
    
    // Navigate straight to the detail page of the new incident to watch simulation run
    setSelectedIncidentId(newInc.id);
    setView("detail");
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", backgroundColor: "var(--bg-primary)", color: "var(--text-primary)" }}>
        <div style={{ textAlign: "center" }}>
          <HeartPulse className="animate-pulse" size={48} style={{ color: "var(--primary)", marginBottom: "16px", animation: "pulse 1.5s infinite ease-in-out" }} />
          <h2 style={{ fontSize: "18px" }}>Booting OpsPilot AI Platform...</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginTop: "6px" }}>Initializing agent telemetry interfaces...</p>
        </div>
      </div>
    );
  }

  const activeIncident = selectedIncidentId ? incidents.find(i => i.id === selectedIncidentId) : null;

  return (
    <div className="app-container">
      
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "32px", padding: "0 8px" }}>
          <div style={{
            width: "36px", height: "36px", borderRadius: "8px", background: "linear-gradient(135deg, var(--primary) 0%, var(--accent-cyan) 100%)",
            display: "flex", alignItems: "center", justifyCenter: "center", color: "#fff", boxShadow: "var(--primary-glow) 0px 0px 12px"
          }}>
            <Terminal size={18} style={{ margin: "auto" }} />
          </div>
          <div>
            <h2 style={{ fontSize: "18px", margin: 0, letterSpacing: "-0.5px" }}>OpsPilot AI</h2>
            <span style={{ fontSize: "10px", color: "var(--text-secondary)", letterSpacing: "0.05em", textTransform: "uppercase" }}>Enterprise Control</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav style={{ display: "flex", flexDirection: "column", gap: "6px", flexGrow: 1 }}>
          <button 
            className="btn" 
            onClick={() => setView("dashboard")}
            style={{
              justifyContent: "flex-start", padding: "12px 14px",
              background: view === "dashboard" ? "rgba(99,102,241,0.08)" : "transparent",
              color: view === "dashboard" ? "var(--text-primary)" : "var(--text-secondary)",
              borderColor: view === "dashboard" ? "var(--card-border-hover)" : "transparent"
            }}
          >
            <Layers size={16} />
            Dashboard
          </button>
          
          <button 
            className="btn" 
            onClick={() => setView("simulator")}
            style={{
              justifyContent: "flex-start", padding: "12px 14px",
              background: view === "simulator" ? "rgba(99,102,241,0.08)" : "transparent",
              color: view === "simulator" ? "var(--text-primary)" : "var(--text-secondary)",
              borderColor: view === "simulator" ? "var(--card-border-hover)" : "transparent"
            }}
          >
            <Sparkles size={16} />
            Ingest Simulator
          </button>

          {activeIncident && (
            <button 
              className="btn" 
              onClick={() => setView("detail")}
              style={{
                justifyContent: "flex-start", padding: "12px 14px",
                background: view === "detail" ? "rgba(99,102,241,0.08)" : "transparent",
                color: view === "detail" ? "var(--text-primary)" : "var(--text-secondary)",
                borderColor: view === "detail" ? "var(--card-border-hover)" : "transparent"
              }}
            >
              <Terminal size={16} />
              Active Workspace
            </button>
          )}

          {/* Running Agents Widget */}
          <div style={{ borderTop: "1px solid var(--card-border)", marginTop: "24px", paddingTop: "24px" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "12px", padding: "0 8px" }}>
              Active Agent Statuses
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "0 8px" }}>
              <div style={{ display: "flex", alignItems: "center", justifySpaceBetween: "space-between", fontSize: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Planner Agent</span>
                <span className="pulse-dot success"></span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifySpaceBetween: "space-between", fontSize: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Log Analyst</span>
                <span className={`pulse-dot \${view === "detail" && activeIncident?.status === "ACTIVE" ? "running" : "success"}`}></span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifySpaceBetween: "space-between", fontSize: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>KB Retriever</span>
                <span className="pulse-dot success"></span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifySpaceBetween: "space-between", fontSize: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Impact Assessor</span>
                <span className="pulse-dot success"></span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifySpaceBetween: "space-between", fontSize: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Action Gen</span>
                <span className="pulse-dot success"></span>
              </div>
            </div>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid var(--card-border)", paddingTop: "16px", paddingBottom: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "0 8px", fontSize: "12px", color: "var(--text-secondary)" }}>
            <ShieldCheck size={14} style={{ color: "var(--status-success)" }} /> Secure Admin Node
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        
        {/* Navigation Bar */}
        <header className="navbar">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "var(--status-success)" }}></span>
            <span style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-secondary)" }}>
              {view === "dashboard" ? "System Health: Operational" : view === "simulator" ? "Simulation Console" : `Incident Workspace: \${activeIncident?.id}`}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              Operator: <strong>Sarah J. (SRE)</strong>
            </div>
          </div>
        </header>

        {/* Dynamic View Loader */}
        <div className="page-container">
          {view === "dashboard" && (
            <Dashboard 
              incidents={incidents} 
              history={history} 
              onSelectIncident={handleSelectIncident}
              onViewSimulator={() => setView("simulator")}
            />
          )}

          {view === "simulator" && (
            <IngestionSimulator 
              onIngest={handleIngestIncident}
              onCancel={() => setView("dashboard")}
            />
          )}

          {view === "detail" && (
            <IncidentDetail 
              incidentId={selectedIncidentId}
              onBack={() => setView("dashboard")}
              onIncidentResolved={handleIncidentResolved}
            />
          )}
        </div>

      </main>

    </div>
  );
}
