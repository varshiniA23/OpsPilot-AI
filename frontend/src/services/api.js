// OpsPilot AI Mock Service API
// Simulates API interactions for incident details, real-time agent traces, and action execution.
// Easily replaceable with real HTTP/WebSocket calls when connecting to a backend.

import { mockIncidents, mockHistory, agentStepsTemplates } from "../mockData";

// In-Memory state for the active app session
let currentIncidents = [...mockIncidents];
let historicalIncidents = [...mockHistory];
let agentTraces = { ...agentStepsTemplates };

// Helper to simulate network latency
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const apiService = {
  /**
   * Fetch all active incidents
   */
  async getIncidents() {
    await delay(300);
    return [...currentIncidents];
  },

  /**
   * Fetch details of a single incident
   */
  async getIncidentById(id) {
    await delay(200);
    const incident = currentIncidents.find((inc) => inc.id === id);
    return incident ? { ...incident } : null;
  },

  /**
   * Fetch historical incident database (memory)
   */
  async getHistoricalIncidents() {
    await delay(300);
    return [...historicalIncidents];
  },

  /**
   * Fetch the agent execution trace for a given incident
   * Supports streaming simulation if a callback is provided
   */
  async getAgentTrace(incidentId, onStepCallback) {
    const steps = agentTraces[incidentId] || [];
    if (!steps.length) return [];

    if (!onStepCallback) {
      return [...steps];
    }

    // Stream the steps with a delay to simulate active agent orchestration
    for (let i = 0; i < steps.length; i++) {
      await delay(800 + Math.random() * 500); // 800-1300ms between agent steps
      onStepCallback(steps.slice(0, i + 1));
    }
    return [...steps];
  },

  /**
   * Approve and execute a specific recommendation command
   */
  async executeRecommendation(incidentId, recommendationId) {
    await delay(1000); // Simulate command execution delay
    
    const incidentIndex = currentIncidents.findIndex((inc) => inc.id === incidentId);
    if (incidentIndex === -1) {
      throw new Error("Incident not found");
    }

    const incident = currentIncidents[incidentIndex];
    const rec = incident.recommendations.find((r) => r.id === recommendationId);
    if (!rec) {
      throw new Error("Recommendation not found");
    }

    // Update incident state to RESOLVED
    const updatedIncident = {
      ...incident,
      status: "RESOLVED",
      resolvedAt: new Date().toISOString(),
      resolutionSummary: `Resolved via Human-in-the-loop action: "${rec.action}". Executed command: \`${rec.command}\`.`,
      metrics: {
        ...incident.metrics,
        errorRate: "0.0%",
        latency: "45ms",
        cpu: "22%"
      }
    };

    currentIncidents[incidentIndex] = updatedIncident;

    // Move to historical list as well
    historicalIncidents.unshift({
      id: incident.id,
      title: incident.title,
      service: incident.service,
      severity: incident.severity,
      resolvedAt: new Date().toISOString().split("T")[0],
      rootCause: `Triggered recommendation: ${rec.action}. Reasoning: ${rec.reasoning}`,
      resolution: rec.action,
      duration: "12 mins",
      leadAgent: "PlannerAgent -> ActionGeneratorAgent",
      confidence: `${rec.confidence}%`
    });

    return updatedIncident;
  },

  /**
   * Ingest a custom/new incident from the simulator
   */
  async ingestIncident(title, service, severity, description, rawLogs) {
    await delay(800);
    const newId = `INC-2026-${Math.floor(100 + Math.random() * 900)}`;
    const newIncident = {
      id: newId,
      title: title || "Unhandled Microservice Exception Spike",
      service: service || "unknown-service",
      severity: severity || "HIGH",
      status: "ACTIVE",
      timestamp: new Date().toISOString(),
      assignedTo: "Operator (Unassigned)",
      description: description || "Manually ingested incident logs via simulation panel.",
      affectedUsers: Math.floor(50 + Math.random() * 1000),
      impactScore: severity === "CRITICAL" ? 9.2 : severity === "HIGH" ? 7.8 : 4.5,
      metrics: {
        cpu: severity === "CRITICAL" ? "95%" : "68%",
        memory: "88%",
        latency: "5,400ms",
        errorRate: "52.4%"
      },
      logs: rawLogs || `2026-06-28 17:00:00 ERROR [${service || "unknown"}] Fatal error processed in main event queue.\nStacktrace:\nError: Connection failed\n  at index.js:142\n  at processTicksAndRejections (node:internal/process/task_queues:95:5)`,
      slackThread: [
        { sender: "SystemIngest", time: "Just Now", message: `🚨 CRITICAL Alert created: ${title}` }
      ],
      jiraTicket: {
        key: `OPS-${Math.floor(8000 + Math.random() * 1000)}`,
        summary: title,
        reporter: "Operator-Manual",
        created: "Just Now",
        comments: 0
      },
      runbooks: [
        {
          name: "Standard Microservice Restart & Rollback SOP",
          source: "SRE-Runbooks-General",
          steps: [
            "Check pod logs using kubectl logs.",
            "Verify environment configurations and secret variables.",
            "If code bug is identified, perform rollback. If network issue, verify route configurations."
          ]
        }
      ],
      historicalIncidents: [],
      recommendations: [
        {
          id: `REC-${newId}-1`,
          action: "Restart Microservice Pods",
          description: "Initiate rolling restart of target pods to release resource locks and clear stale in-memory buffers.",
          confidence: 85,
          risk: "LOW",
          reasoning: "Restarting service pods is safe and will clear out active memory fragmentation or leaking references. Traffic will failover to sibling pods during rolling update.",
          command: `kubectl rollout restart deployment/${service || "unknown-service"} -n default`,
          references: ["Standard Microservice Restart SOP"],
          executedLogs: `Executing: kubectl rollout restart deployment/${service || "unknown-service"} -n default
Rolling restart initiated. Recreating pods...
New pods online. Memory stabilized. System healthy.`
        },
        {
          id: `REC-${newId}-2`,
          action: "Scale Out Replicas",
          description: "Scale replica count of target service by +3 to absorb current thread exhaustion.",
          confidence: 72,
          risk: "LOW",
          reasoning: "Scaling target deployment replica count will relieve load and prevent thread-lock conditions by distributing traffic, but will not address code-level leak.",
          command: `kubectl scale deployment/${service || "unknown-service"} --replicas=6 -n default`,
          references: ["Standard Scaling SOP"],
          executedLogs: `Scaling replicas to 6...
Replicas provisioned. Traffic distributed.`
        }
      ]
    };

    // Add agent execution steps for the new incident
    agentTraces[newId] = [
      { time: "Just Now", agent: "Planner Agent", message: `Received manual ingestion alert ${newId}. Scanning payload.`, status: "completed" },
      { time: "Just Now", agent: "Log Analyst Agent", message: `Analyzing raw logs. Detected key exceptions in service '${service}'.`, status: "completed" },
      { time: "Just Now", agent: "Knowledge Retriever Agent", message: "Searching local directories. No historical duplicates found, loading generic runbooks.", status: "completed" },
      { time: "Just Now", agent: "Impact Assessor Agent", message: "Calculating risk index. Affected users: " + newIncident.affectedUsers + ". Risk status rating complete.", status: "completed" },
      { time: "Just Now", agent: "Action Generator Agent", message: `Formulating recommendations. Recommendations #1 (Restart) & #2 (Scale) generated. Awaiting approval.`, status: "completed" }
    ];

    currentIncidents.unshift(newIncident);
    return newIncident;
  }
};
