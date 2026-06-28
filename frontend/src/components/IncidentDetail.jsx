import React, { useState, useEffect, useRef } from "react";
import { 
  ArrowLeft, Terminal, MessageSquare, BookOpen, Clock, Activity, Cpu, 
  Database, User, ShieldAlert, Sparkles, Check, Play, AlertCircle, RefreshCw
} from "lucide-react";
import { apiService } from "../services/api";

export default function IncidentDetail({ incidentId, onBack, onIncidentResolved }) {
  const [incident, setIncident] = useState(null);
  const [agentSteps, setAgentSteps] = useState([]);
  const [simulationState, setSimulationState] = useState("idle"); // idle, running, finished
  const [selectedRecId, setSelectedRecId] = useState("");
  const [executionState, setExecutionState] = useState("idle"); // idle, executing, completed
  const [executedLogsText, setExecutedLogsText] = useState("");
  const [activeTab, setActiveTab] = useState("logs"); // logs, slack, runbooks, history
  
  const terminalEndRef = useRef(null);

  // Load incident details and trigger simulation if active
  useEffect(() => {
    let active = true;

    async function loadIncident() {
      const data = await apiService.getIncidentById(incidentId);
      if (!active) return;
      setIncident(data);

      if (data.status === "RESOLVED") {
        // Immediately load finished state
        const steps = await apiService.getAgentTrace(data.id);
        setAgentSteps(steps);
        setSimulationState("finished");
        
        // Show executed log
        const executedRec = data.recommendations?.[0] || {};
        setSelectedRecId(executedRec.id || "");
        setExecutionState("completed");
        setExecutedLogsText(executedRec.executedLogs || "Command executed successfully.");
      } else {
        // Run agent simulation
        setSimulationState("running");
        setAgentSteps([]);
        setSelectedRecId("");
        setExecutionState("idle");
        setExecutedLogsText("");

        try {
          await apiService.getAgentTrace(data.id, (currentSteps) => {
            if (active) {
              setAgentSteps(currentSteps);
            }
          });
          if (active) {
            setSimulationState("finished");
            // Auto-select first recommendation
            if (data.recommendations?.length > 0) {
              setSelectedRecId(data.recommendations[0].id);
            }
          }
        } catch (e) {
          console.error("Simulation failed", e);
        }
      }
    }

    loadIncident();
    return () => { active = false; };
  }, [incidentId]);

  // Scroll to bottom of terminal during logs execution
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [executedLogsText]);

  if (!incident) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", color: "var(--text-secondary)" }}>
        <div style={{ textAlign: "center" }}>
          <RefreshCw className="animate-spin" size={24} style={{ marginBottom: "12px", animation: "pulse 1.5s infinite" }} />
          Loading Incident Workspace...
        </div>
      </div>
    );
  }

  const handleExecuteAction = async (rec) => {
    if (!rec) return;
    setExecutionState("executing");
    setExecutedLogsText("");

    // Simulate logs typing effect
    const lines = rec.executedLogs.split("\n");
    for (let i = 0; i < lines.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 350 + Math.random() * 300));
      setExecutedLogsText((prev) => prev + (prev ? "\n" : "") + lines[i]);
    }

    try {
      const updatedIncident = await apiService.executeRecommendation(incident.id, rec.id);
      setIncident(updatedIncident);
      setExecutionState("completed");
      onIncidentResolved(updatedIncident);
    } catch (e) {
      alert("Execution error: " + e.message);
      setExecutionState("idle");
    }
  };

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

  const selectedRec = incident.recommendations?.find((r) => r.id === selectedRecId);

  return (
    <div className="animate-slide-up" style={{ height: "100%", display: "flex", flexDirection: "column", gap: "20px" }}>
      
      {/* Header Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--card-border)", paddingBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button className="btn btn-secondary" onClick={onBack} style={{ padding: "8px", borderRadius: "50%" }}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "14px", color: "var(--primary)", fontWeight: 600 }}>{incident.id}</span>
              <h1 style={{ fontSize: "22px", margin: 0 }}>{incident.title}</h1>
              {getSeverityBadge(incident.severity)}
              <span className={`badge \${incident.status === 'ACTIVE' ? 'badge-critical' : 'badge-success'}`}>
                {incident.status}
              </span>
            </div>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "4px" }}>
              Target microservice: <code style={{ fontSize: "11px", background: "var(--bg-tertiary)", padding: "2px 6px" }}>{incident.service}</code> | Assigned to: <strong>{incident.assignedTo}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Main Workspace Layout Split */}
      <div className="workspace-grid" style={{ minHeight: "650px" }}>
        
        {/* Left Side: Incident Diagnostics (Logs, Metrics, Chats, Runbooks) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          {/* Internal Telemetry Metrics */}
          <div className="glass-card" style={{ padding: "18px 24px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", background: "rgba(13, 18, 34, 0.4)" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                <Cpu size={12} /> CPU Usage
              </div>
              <div style={{ fontSize: "18px", fontWeight: 700, marginTop: "4px", color: incident.status === "ACTIVE" && parseFloat(incident.metrics.cpu) > 85 ? "var(--status-critical)" : "var(--text-primary)" }}>
                {incident.metrics.cpu}
              </div>
            </div>
            <div style={{ textAlign: "center", borderLeft: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                <Activity size={12} /> Latency (P99)
              </div>
              <div style={{ fontSize: "18px", fontWeight: 700, marginTop: "4px", color: incident.status === "ACTIVE" && parseFloat(incident.metrics.latency) > 2000 ? "var(--status-critical)" : "var(--text-primary)" }}>
                {incident.metrics.latency}
              </div>
            </div>
            <div style={{ textAlign: "center", borderLeft: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                <ShieldAlert size={12} /> Error Rate
              </div>
              <div style={{ fontSize: "18px", fontWeight: 700, marginTop: "4px", color: incident.status === "ACTIVE" && parseFloat(incident.metrics.errorRate) > 10 ? "var(--status-critical)" : "var(--text-primary)" }}>
                {incident.metrics.errorRate}
              </div>
            </div>
            <div style={{ textAlign: "center", borderLeft: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                <User size={12} /> Affected Users
              </div>
              <div style={{ fontSize: "18px", fontWeight: 700, marginTop: "4px", color: "var(--status-warning)" }}>
                {incident.affectedUsers}
              </div>
            </div>
          </div>

          {/* Diagnostic Context Tab container */}
          <div className="glass-card" style={{ flexGrow: 1, display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}>
            <div style={{ display: "flex", background: "rgba(255,255,255,0.02)", borderBottom: "1px solid var(--card-border)" }}>
              <button 
                onClick={() => setActiveTab("logs")}
                style={{
                  padding: "14px 20px", background: "none", border: "none", color: activeTab === "logs" ? "var(--primary)" : "var(--text-secondary)",
                  borderBottom: activeTab === "logs" ? "2px solid var(--primary)" : "none", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px"
                }}
              >
                <Terminal size={14} /> Production Logs
              </button>
              <button 
                onClick={() => setActiveTab("slack")}
                style={{
                  padding: "14px 20px", background: "none", border: "none", color: activeTab === "slack" ? "var(--primary)" : "var(--text-secondary)",
                  borderBottom: activeTab === "slack" ? "2px solid var(--primary)" : "none", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px"
                }}
              >
                <MessageSquare size={14} /> Slack Escalation ({incident.slackThread?.length || 0})
              </button>
              <button 
                onClick={() => setActiveTab("runbooks")}
                style={{
                  padding: "14px 20px", background: "none", border: "none", color: activeTab === "runbooks" ? "var(--primary)" : "var(--text-secondary)",
                  borderBottom: activeTab === "runbooks" ? "2px solid var(--primary)" : "none", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px"
                }}
              >
                <BookOpen size={14} /> Runbook Reference
              </button>
            </div>

            <div style={{ padding: "20px", overflowY: "auto", flexGrow: 1, maxHeight: "400px" }}>
              {activeTab === "logs" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>Stdout/Stderr logs from container group</span>
                  </div>
                  <pre 
                    style={{ 
                      background: "#05070e", padding: "16px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)",
                      fontFamily: "var(--font-mono)", fontSize: "12px", color: "#fca5a5", overflowX: "auto", whiteSpace: "pre-wrap"
                    }}
                  >
                    {incident.logs}
                  </pre>
                </div>
              )}

              {activeTab === "slack" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {incident.slackThread?.map((msg, i) => (
                    <div key={i} style={{ display: "flex", gap: "12px", background: "rgba(255,255,255,0.01)", padding: "10px 14px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.03)" }}>
                      <div style={{
                        width: "32px", height: "32px", borderRadius: "50%", background: "var(--bg-tertiary)", display: "flex",
                        alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "bold", color: "var(--primary)"
                      }}>
                        {msg.sender.substring(0, 2).toUpperCase()}
                      </div>
                      <div style={{ flexGrow: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "4px" }}>
                          <span style={{ fontSize: "13px", fontWeight: 600 }}>{msg.sender}</span>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{msg.time}</span>
                        </div>
                        <p style={{ fontSize: "13px", color: "var(--text-primary)" }}>{msg.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "runbooks" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {incident.runbooks?.map((runbook, i) => (
                    <div key={i} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <h4 style={{ fontSize: "14px", color: "var(--primary)" }}>{runbook.name}</h4>
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Source: {runbook.source}</span>
                      </div>
                      <ol style={{ paddingLeft: "20px", color: "var(--text-secondary)", fontSize: "13px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        {runbook.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Side: Multi-Agent Simulation, Recommendations, and HITL Execution */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          {/* Agent Simulation Trace */}
          <div className="glass-card" style={{ borderLeft: "4px solid var(--accent-purple)", display: "flex", flexDirection: "column", gap: "12px", background: "rgba(168,85,247,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Sparkles size={18} style={{ color: "var(--accent-purple)" }} />
                <h3 style={{ fontSize: "16px", margin: 0 }}>Planner Agent Orchestrator</h3>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {simulationState === "running" && (
                  <>
                    <span className="pulse-dot running"></span>
                    <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>Simulating Agents...</span>
                  </>
                )}
                {simulationState === "finished" && (
                  <span style={{ fontSize: "12px", color: "var(--status-success)" }}>Task Analyzed</span>
                )}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "190px", overflowY: "auto", paddingRight: "4px" }}>
              {agentSteps.map((step, idx) => (
                <div key={idx} style={{ display: "flex", gap: "10px", fontSize: "12px", borderBottom: "1px solid rgba(255,255,255,0.02)", paddingBottom: "6px" }}>
                  <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-muted)", flexShrink: 0 }}>[{step.time.split(" ")[1] || step.time}]</span>
                  <strong style={{ color: "var(--accent-cyan)", flexShrink: 0, width: "120px" }}>{step.agent}:</strong>
                  <span style={{ color: "var(--text-primary)" }}>{step.message}</span>
                </div>
              ))}
              {simulationState === "running" && (
                <div style={{ display: "flex", gap: "10px", fontSize: "12px", fontStyle: "italic", color: "var(--text-muted)" }}>
                  <span className="pulse-dot running" style={{ flexShrink: 0, marginTop: "4px" }}></span>
                  Planner scheduling next specialist...
                </div>
              )}
            </div>
          </div>

          {/* Explainable AI Recommendations Deck */}
          {simulationState === "finished" && (
            <div className="glass-card" style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: "16px" }}>
              <h3 style={{ fontSize: "16px", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                Next Best Actions (Human-in-the-Loop)
              </h3>

              {incident.status === "ACTIVE" && (
                <div style={{ display: "flex", gap: "10px" }}>
                  {incident.recommendations?.map((rec) => (
                    <button
                      key={rec.id}
                      onClick={() => {
                        if (executionState === "idle") {
                          setSelectedRecId(rec.id);
                        }
                      }}
                      disabled={executionState !== "idle"}
                      style={{
                        flex: 1, padding: "12px", border: "1px solid",
                        borderColor: selectedRecId === rec.id ? "var(--primary)" : "var(--card-border)",
                        background: selectedRecId === rec.id ? "rgba(99,102,241,0.08)" : "none",
                        color: selectedRecId === rec.id ? "var(--text-primary)" : "var(--text-secondary)",
                        borderRadius: "8px", cursor: "pointer", transition: "all 0.2s ease", textAlign: "left"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                        <span style={{ fontSize: "11px", fontWeight: "bold", fontFamily: "var(--font-mono)" }}>{rec.id}</span>
                        <span style={{
                          fontSize: "11px", color: rec.confidence >= 90 ? "var(--status-success)" : "var(--status-warning)", fontWeight: "bold"
                        }}>{rec.confidence}% Conf</span>
                      </div>
                      <span style={{ fontSize: "13px", fontWeight: 600, display: "block" }}>{rec.action}</span>
                      <span style={{ fontSize: "11px", color: rec.risk === "LOW" ? "var(--status-success)" : "var(--status-warning)", marginTop: "4px", display: "inline-block" }}>
                        Risk: {rec.risk}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Recommendation Details / Description */}
              {selectedRec && (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px", background: "rgba(255,255,255,0.02)", padding: "16px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  
                  {/* Explanations & Evidence */}
                  <div>
                    <h4 style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500, marginBottom: "4px" }}>Recommendation Analysis:</h4>
                    <p style={{ fontSize: "13px", lineHeight: 1.4 }}>{selectedRec.description}</p>
                  </div>
                  
                  <div>
                    <h4 style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500, marginBottom: "4px" }}>AI Reasoning Path:</h4>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)", lineHeight: 1.4 }}>{selectedRec.reasoning}</p>
                  </div>

                  {selectedRec.references?.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500, marginBottom: "4px" }}>Decision Evidence:</h4>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {selectedRec.references.map((ref, idx) => (
                          <span key={idx} style={{ fontSize: "11px", backgroundColor: "var(--bg-tertiary)", padding: "3px 8px", borderRadius: "4px", border: "1px solid rgba(255,255,255,0.05)" }}>
                            {ref}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Planned Command execution */}
                  {incident.status === "ACTIVE" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", borderTop: "1px dashed rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                      <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: 600 }}>Command to Execute:</span>
                      <pre style={{ background: "#05070e", padding: "8px 12px", borderRadius: "6px", fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--accent-cyan)", border: "1px solid rgba(255,255,255,0.05)" }}>
                        {selectedRec.command}
                      </pre>
                      
                      <button 
                        className="btn btn-primary" 
                        onClick={() => handleExecuteAction(selectedRec)}
                        disabled={executionState !== "idle"}
                        style={{ marginTop: "6px", width: "100%" }}
                      >
                        {executionState === "executing" ? (
                          <>
                            <span className="pulse-dot running" style={{ marginRight: "6px" }}></span> Running Command...
                          </>
                        ) : (
                          <>
                            <Play size={14} /> Approve and Run Command
                          </>
                        )}
                      </button>
                    </div>
                  )}

                </div>
              )}

              {/* Execution Console Terminal (typing commands) */}
              {(executionState === "executing" || executionState === "completed") && (
                <div className="terminal-console" style={{ height: "180px", display: "flex", flexDirection: "column" }}>
                  <div className="terminal-header">
                    <span className="terminal-dot red"></span>
                    <span className="terminal-dot yellow"></span>
                    <span className="terminal-dot green"></span>
                    <span className="terminal-title">Executor Console</span>
                    {executionState === "executing" && <span className="pulse-dot running" style={{ marginLeft: "auto" }}></span>}
                    {executionState === "completed" && <Check size={14} style={{ color: "var(--status-success)", marginLeft: "auto" }} />}
                  </div>
                  <div style={{ flexGrow: 1, overflowY: "auto", whiteSpace: "pre-wrap" }}>
                    {executedLogsText}
                    <div ref={terminalEndRef}></div>
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
