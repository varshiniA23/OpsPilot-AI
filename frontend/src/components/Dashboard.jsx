import React from "react";
import { AlertOctagon, AlertTriangle, CheckCircle, Clock, Activity, ArrowRight, Sparkles } from "lucide-react";

export default function Dashboard({ incidents, history, onSelectIncident, onViewSimulator }) {
  const activeCount = incidents.filter((i) => i.status === "ACTIVE").length;
  const criticalCount = incidents.filter((i) => i.status === "ACTIVE" && i.severity === "CRITICAL").length;
  const resolvedCount = incidents.filter((i) => i.status === "RESOLVED").length;
  
  // Calculate average MTTR or use mock
  const avgMTTR = "12.8 mins";
  const systemHealth = criticalCount > 0 ? "Degraded" : activeCount > 0 ? "Warning" : "Healthy";

  const getSeverityBadge = (sev) => {
    switch (sev) {
      case "CRITICAL":
        return <span className="badge badge-critical">Critical</span>;
      case "HIGH":
        return <span className="badge badge-warning">High</span>;
      default:
        return <span className="badge" style={{ backgroundColor: "rgba(99,102,241,0.1)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.2)" }}>{sev}</span>;
    }
  };

  const getStatusBadge = (status) => {
    if (status === "ACTIVE") {
      return (
        <span className="badge badge-critical" style={{ animation: "flash-glow 2s infinite" }}>
          <span className="pulse-dot danger"></span> Active
        </span>
      );
    }
    return (
      <span className="badge badge-success">
        <span className="pulse-dot success"></span> Resolved
      </span>
    );
  };

  return (
    <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      
      {/* Header and Action Banner */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "32px", margin: 0, letterSpacing: "-0.5px" }}>Incident Command Center</h1>
          <p style={{ color: "var(--text-secondary)", marginTop: "4px" }}>
            Real-time Agentic AI orchestration dashboard for Enterprise Next Best Action.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onViewSimulator}>
          <Sparkles size={16} /> Ingest Mock Incident
        </button>
      </div>

      {/* Metrics Row */}
      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: "rgba(244, 63, 94, 0.12)", color: "var(--status-critical)" }}>
            <AlertOctagon size={24} />
          </div>
          <div className="metric-details">
            <h4>Active Incidents</h4>
            <div className="metric-value">{activeCount}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: "rgba(16, 185, 129, 0.12)", color: "var(--status-success)" }}>
            <CheckCircle size={24} />
          </div>
          <div className="metric-details">
            <h4>Resolved (24h)</h4>
            <div className="metric-value">{resolvedCount}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ backgroundColor: "rgba(99, 102, 241, 0.12)", color: "var(--primary)" }}>
            <Clock size={24} />
          </div>
          <div className="metric-details">
            <h4>Average MTTR</h4>
            <div className="metric-value">{avgMTTR}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-wrapper" style={{ 
            backgroundColor: systemHealth === "Healthy" ? "rgba(16, 185, 129, 0.12)" : systemHealth === "Warning" ? "rgba(245, 158, 11, 0.12)" : "rgba(244, 63, 94, 0.12)", 
            color: systemHealth === "Healthy" ? "var(--status-success)" : systemHealth === "Warning" ? "var(--status-warning)" : "var(--status-critical)" 
          }}>
            <Activity size={24} />
          </div>
          <div className="metric-details">
            <h4>System Status</h4>
            <div className="metric-value">{systemHealth}</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Active incidents & Memory */}
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: "28px" }}>
        
        {/* Active Incidents List */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: "18px", margin: 0 }}>Active Operations Workload</h2>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Auto-refreshing</span>
          </div>

          {incidents.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center", color: "var(--text-secondary)" }}>
              No incidents reported. All services are nominal.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {incidents.map((incident) => (
                <div 
                  key={incident.id} 
                  className="glass-card" 
                  onClick={() => onSelectIncident(incident.id)}
                  style={{ 
                    padding: "18px 20px", 
                    cursor: "pointer", 
                    borderLeft: incident.status === "ACTIVE" 
                      ? incident.severity === "CRITICAL" 
                        ? "4px solid var(--status-critical)" 
                        : "4px solid var(--status-warning)"
                      : "4px solid var(--status-success)",
                    background: "rgba(13, 18, 34, 0.4)",
                    transition: "transform 0.2s ease, border-color 0.2s ease"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateX(4px)";
                    e.currentTarget.style.borderColor = "var(--primary)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "none";
                    e.currentTarget.style.borderColor = incident.status === "ACTIVE" 
                      ? incident.severity === "CRITICAL" 
                        ? "var(--status-critical)" 
                        : "var(--status-warning)"
                      : "var(--status-success)";
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--primary)", fontWeight: 600 }}>{incident.id}</span>
                        <h3 style={{ fontSize: "16px", margin: 0 }}>{incident.title}</h3>
                      </div>
                      <span style={{ fontSize: "13px", color: "var(--text-secondary)", display: "block", marginTop: "4px" }}>
                        Service: <code style={{ fontSize: "11px", background: "var(--bg-tertiary)", padding: "2px 6px" }}>{incident.service}</code> | Impact: {incident.affectedUsers} users
                      </span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {getSeverityBadge(incident.severity)}
                        {getStatusBadge(incident.status)}
                      </div>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                        {new Date(incident.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                  
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "10px", marginTop: "10px" }}>
                    <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                      Assigned: <strong>{incident.assignedTo}</strong>
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "var(--primary)", fontWeight: 500 }}>
                      Open Action Console <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Knowledge & Memory Logs */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* Agent Memory Platform */}
          <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ fontSize: "18px", margin: 0 }}>Platform Memory Retrieval</h2>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              Historical knowledge retrieved by memory matching scripts for incident correlation:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {history.slice(0, 3).map((item) => (
                <div key={item.id} style={{ padding: "12px", border: "1px solid var(--card-border)", borderRadius: "8px", background: "rgba(255,255,255,0.01)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--primary)", fontFamily: "var(--font-mono)" }}>{item.id}</span>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{item.resolvedAt}</span>
                  </div>
                  <h4 style={{ fontSize: "13px", margin: 0, color: "var(--text-primary)" }}>{item.title}</h4>
                  <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    Root Cause: <span style={{ color: "#e2e8f0" }}>{item.rootCause}</span>
                  </p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px dashed rgba(255,255,255,0.05)", paddingTop: "6px", marginTop: "6px", fontSize: "11px" }}>
                    <span style={{ color: "var(--status-success)" }}>Remediation: {item.resolution}</span>
                    <span style={{ color: "var(--text-muted)" }}>Confidence: {item.confidence}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats Panel */}
          <div className="glass-card" style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(6,182,212,0.15) 100%)" }}>
            <h3 style={{ fontSize: "16px", marginBottom: "8px" }}>Explainable AI Metrics</h3>
            <p style={{ fontSize: "12px", color: "var(--text-secondary)", lineHeight: 1.4 }}>
              The platform correlates log parameters, system events, and chat discussions to generate structured action steps. Current Agent Recommendation Accuracy is estimated at <strong>94.2%</strong> based on manual validation.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
