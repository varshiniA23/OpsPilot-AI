import React, { useState } from "react";
import { Terminal, ArrowLeft, Send, Sparkles } from "lucide-react";

const templates = [
  {
    name: "Billing Service Timeout (HTTP 502)",
    title: "Billing Gateway API timeout during validation",
    service: "billing-service",
    severity: "HIGH",
    description: "The payment gateway integration throws recurring socket timeouts. Webhooks fail to synchronize checkout flows.",
    logs: `2026-06-28 17:01:00 ERROR [billing-service] [req-bill-20] GatewayException: SocketTimeoutException: Read timed out to api.stripe.com
2026-06-28 17:01:01 WARN  [billing-service] [req-bill-20] Retrying request (Attempt 1/3) after 1000ms delay...
2026-06-28 17:01:03 ERROR [billing-service] [req-bill-20] Failed all 3 retry attempts for token tok_visa_test
2026-06-28 17:01:04 FATAL [billing-service] Stripe API offline or webhook signature validation timed out.`
  },
  {
    name: "Redis Cache Out of Memory",
    title: "Redis cache memory exhaustion storm",
    service: "cache-service",
    severity: "CRITICAL",
    description: "The session caching instance has reached its maxmemory allocation limit, and cache writes are failing completely.",
    logs: `2026-06-28 17:03:00 ERROR [cache-service] RedisCommandException: OOM command not allowed when used memory > 'maxmemory'
2026-06-28 17:03:01 INFO  [cache-service] Server memory: 8.00 GB, Limit: 8.00 GB. Current eviction policy: noeviction
2026-06-28 17:03:02 ERROR [web-gateway] Failed to write session auth_token_x9201 to cache cluster. Defaulting to DB read (Warning: DB thread overload)`
  },
  {
    name: "Payment Processing DB Pool Leaks",
    title: "Payment service connection pool leaks",
    service: "payment-service",
    severity: "CRITICAL",
    description: "A recent payment service patch forgot to release connection handles in nested try-catch blocks.",
    logs: `2026-06-28 17:05:00 WARN  [payment-service] HikariPool-1 - Connection leak detection triggered for connection: conn-91023
2026-06-28 17:05:05 ERROR [payment-service] HikariPool-1 - Connection is not available, request timed out after 30000ms.
2026-06-28 17:05:06 FATAL [payment-service] Cannot execute database command. Pool is fully exhausted (Active: 50, Idle: 0, Waiting: 142)`
  }
];

export default function IngestionSimulator({ onIngest, onCancel }) {
  const [selectedTemplateIndex, setSelectedTemplateIndex] = useState(-1);
  const [title, setTitle] = useState("");
  const [service, setService] = useState("billing-service");
  const [severity, setSeverity] = useState("HIGH");
  const [description, setDescription] = useState("");
  const [logs, setLogs] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectTemplate = (e) => {
    const idx = parseInt(e.target.value);
    setSelectedTemplateIndex(idx);
    if (idx >= 0 && idx < templates.length) {
      const t = templates[idx];
      setTitle(t.title);
      setService(t.service);
      setSeverity(t.severity);
      setDescription(t.description);
      setLogs(t.logs);
    } else {
      setTitle("");
      setService("custom-service");
      setSeverity("MEDIUM");
      setDescription("");
      setLogs("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !service || !logs) {
      alert("Please fill in Title, Service, and Log fields.");
      return;
    }
    setIsSubmitting(true);
    await onIngest(title, service, severity, description, logs);
    setIsSubmitting(false);
  };

  return (
    <div className="animate-slide-up" style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
        <button 
          className="btn btn-secondary" 
          onClick={onCancel} 
          style={{ padding: "8px", borderRadius: "50%" }}
        >
          <ArrowLeft size={16} />
        </button>
        <h1 style={{ fontSize: "28px", margin: 0 }}>Incident Ingestion Simulator</h1>
      </div>

      <div className="glass-card">
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          
          <div className="form-group">
            <label className="form-label">Pre-configured Incident Templates</label>
            <select 
              className="form-select" 
              value={selectedTemplateIndex} 
              onChange={handleSelectTemplate}
            >
              <option value="-1">-- Construct Custom Incident --</option>
              {templates.map((t, idx) => (
                <option key={idx} value={idx}>{t.name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="form-group">
              <label className="form-label">Target Service Name *</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g. order-service" 
                value={service}
                onChange={(e) => setService(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Severity Level</label>
              <select 
                className="form-select" 
                value={severity} 
                onChange={(e) => setSeverity(e.target.value)}
              >
                <option value="CRITICAL">Critical (P1)</option>
                <option value="HIGH">High (P2)</option>
                <option value="MEDIUM">Medium (P3)</option>
                <option value="LOW">Low (P4)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Incident Title / Brief *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Application Failure on Route /checkout" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Incident Description / Business Impact</label>
            <textarea 
              className="form-textarea" 
              placeholder="Brief description of symptoms and observed business impact..." 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Raw Production System Logs *</label>
            <textarea 
              className="form-textarea" 
              style={{ fontFamily: "var(--font-mono)", fontSize: "12px", minHeight: "150px" }}
              placeholder="Paste raw stacktraces or console output lines here..." 
              value={logs}
              onChange={(e) => setLogs(e.target.value)}
              required
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", borderTop: "1px solid var(--card-border)", paddingTop: "20px" }}>
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <span className="pulse-dot running" style={{ marginRight: "6px" }}></span> Orchestrating Agents...
                </>
              ) : (
                <>
                  <Send size={16} /> Stream to Planner Agent
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
