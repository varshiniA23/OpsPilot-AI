import os
from typing import Dict, List, Any
try:
    from typing_extensions import TypedDict
except ImportError:
    from typing import TypedDict

# Core dependencies (wrapped in try/except fallback logic to prevent crash during import)
try:
    import google.generativeai as genai
    HAS_GEMINI_SDK = True
except ImportError:
    HAS_GEMINI_SDK = False

try:
    from langgraph.graph import StateGraph, END
    HAS_LANGGRAPH = True
except ImportError:
    HAS_LANGGRAPH = False

# Setup Gemini API key
api_key = os.getenv("GEMINI_API_KEY")
if api_key and HAS_GEMINI_SDK:
    genai.configure(api_key=api_key)
    has_gemini = True
else:
    has_gemini = False

def call_gemini(prompt: str, default_response: str) -> str:
    if not has_gemini:
        return default_response
    try:
        model = genai.GenerativeModel("gemini-2.5-flash")
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"Gemini API call failed: {e}")
        return default_response

# Define LangGraph State schema
class AgentState(TypedDict):
    incident_id: str
    title: str
    service: str
    severity: str
    logs: str
    description: str
    log_analysis: Dict[str, Any]
    knowledge_retrieval: List[Dict[str, Any]]
    business_impact: Dict[str, Any]
    root_cause: Dict[str, Any]
    recommendations: List[Dict[str, Any]]

# --- Nodes Implementation ---

def planner_node(state: AgentState) -> Dict[str, Any]:
    print("[Agent] Planner Agent activated.")
    return {}

def log_analysis_node(state: AgentState) -> Dict[str, Any]:
    logs = state.get("logs", "")
    service = state.get("service", "")
    print(f"[Agent] Log Analyst analyzing logs for {service}.")
    
    prompt = f"""
    Analyze the following SRE console log block for microservice '{service}':
    ---
    {logs}
    ---
    Identify the error patterns, key exception keywords, or stacktrace failure reasons.
    Respond with a 1-sentence analytical summary.
    """
    
    default_summary = "Timeout occurred in connection pool"
    if "memory" in logs.lower() or "oom" in logs.lower():
        default_summary = "Memory exhaustion limit exceeded (OOM)"
    elif "stripe" in logs.lower() or "billing" in logs.lower():
        default_summary = "Socket read timeout to Stripe Payment API gateway"
    elif "denied" in logs.lower() or "permission" in logs.lower():
        default_summary = "Permission denied while attempting resource access"
        
    analysis = call_gemini(prompt, default_summary)
    return {"log_analysis": {"summary": analysis}}

def knowledge_retrieval_node(state: AgentState) -> Dict[str, Any]:
    service = state.get("service", "")
    logs = state.get("logs", "")
    print(f"[Agent] Knowledge Retriever looking up SOPs for {service}.")
    
    runbooks = [
        {
            "name": "General Service Restart & Scale SOP",
            "steps": ["Verify Pod metrics.", "Run rolling restart to release threads."]
        }
    ]
    
    if "stripe" in logs.lower() or "billing" in logs.lower():
        runbooks.append({
            "name": "Stripe Webhook Outage SOP",
            "steps": ["Validate API credentials in vault.", "Verify route configurations."]
        })
    elif "memory" in logs.lower() or "oom" in logs.lower():
        runbooks.append({
            "name": "Redis MaxMemory Leak Recovery SOP",
            "steps": ["Flush cache buffers.", "Toggle eviction policy to volatile-lru."]
        })
        
    return {"knowledge_retrieval": runbooks}

def business_impact_node(state: AgentState) -> Dict[str, Any]:
    severity = state.get("severity", "HIGH").upper()
    print(f"[Agent] Business Impact Assessor examining blast radius for severity {severity}.")
    
    users = 750 if severity == "CRITICAL" else 150 if severity == "HIGH" else 20
    score = 9.4 if severity == "CRITICAL" else 7.2 if severity == "HIGH" else 4.0
    revenue = "$10,000/hr" if severity == "CRITICAL" else "$1,200/hr" if severity == "HIGH" else "$50/hr"
    
    return {
        "business_impact": {
            "affected_users": users,
            "impact_score": score,
            "revenue_at_risk": revenue
        }
    }

def root_cause_node(state: AgentState) -> Dict[str, Any]:
    summary = state.get("log_analysis", {}).get("summary", "Uncategorized server error")
    service = state.get("service", "")
    print(f"[Agent] Root Cause Analyzer compiling diagnostics for {service}.")
    
    prompt = f"""
    Identify the root cause and a confidence percentage (0 to 100) based on this diagnostic summary: '{summary}'
    Format response strictly as: Cause: [cause] | Confidence: [score]
    """
    
    default_cause = f"Database thread-lock or connection leak in {service}"
    default_conf = 85
    
    if "memory" in summary.lower() or "oom" in summary.lower():
        default_cause = f"OutOfMemory (OOM) memory leak in service {service}"
        default_conf = 90
    elif "stripe" in summary.lower() or "gateway" in summary.lower():
        default_cause = "Third-party gateway socket timeout (api.stripe.com)"
        default_conf = 95
    elif "permission" in summary.lower() or "denied" in summary.lower():
        default_cause = "Config secret permission mismatch or missing keys"
        default_conf = 88
        
    res = call_gemini(prompt, f"Cause: {default_cause} | Confidence: {default_conf}")
    
    cause = default_cause
    conf = default_conf
    
    try:
        if "Cause:" in res:
            parts = res.split("|")
            cause = parts[0].replace("Cause:", "").strip()
            conf_str = parts[1].replace("Confidence:", "").replace("%", "").strip()
            conf = int(conf_str)
    except Exception:
        pass
        
    return {"root_cause": {"cause": cause, "confidence": conf}}

def recommendation_node(state: AgentState) -> Dict[str, Any]:
    cause = state.get("root_cause", {}).get("cause", "Unknown failure")
    service = state.get("service", "")
    print(f"[Agent] Action Generator proposing steps for root cause: {cause}.")
    
    recommendations = []
    
    if "stripe" in cause.lower() or "timeout" in cause.lower() or "gateway" in cause.lower():
        recommendations.append({
            "id": "REC-1",
            "action": "Restart Web Gateway Pods",
            "confidence": 92,
            "risk": "LOW",
            "reasoning": f"Timeout loops detected. Restarting {service} will clear out connections stuck in socket-wait.",
            "command": f"kubectl rollout restart deployment/{service} -n default"
        })
        recommendations.append({
            "id": "REC-2",
            "action": "Configure Timeout Fallbacks",
            "confidence": 80,
            "risk": "MEDIUM",
            "reasoning": f"Scale pods count by +2 to absorb traffic retry storms.",
            "command": f"kubectl scale deployment/{service} --replicas=5 -n default"
        })
    elif "memory" in cause.lower() or "oom" in cause.lower():
        recommendations.append({
            "id": "REC-1",
            "action": "Restart Microservice Pods",
            "confidence": 95,
            "risk": "LOW",
            "reasoning": "OutOfMemory condition detected. Restarting pods immediately frees up system buffers.",
            "command": f"kubectl rollout restart deployment/{service} -n default"
        })
        recommendations.append({
            "id": "REC-2",
            "action": "Configure Redis Eviction",
            "confidence": 82,
            "risk": "MEDIUM",
            "reasoning": "Evict older session keys to clear maximum memory boundary locks.",
            "command": "redis-cli config set maxmemory-policy volatile-lru"
        })
    else:
        recommendations.append({
            "id": "REC-1",
            "action": "Restart Service Deployment",
            "confidence": 85,
            "risk": "LOW",
            "reasoning": "Clear out stale local threads by triggering a rolling update restart.",
            "command": f"kubectl rollout restart deployment/{service} -n default"
        })
        
    return {"recommendations": recommendations}

# --- State Machine Graph Compilation ---

def run_agents_workflow(incident_data: Dict[str, Any]) -> Dict[str, Any]:
    initial_state = {
        "incident_id": incident_data.get("id", ""),
        "title": incident_data.get("title", ""),
        "service": incident_data.get("service", ""),
        "severity": incident_data.get("severity", ""),
        "logs": incident_data.get("logs", ""),
        "description": incident_data.get("description", ""),
        "log_analysis": {},
        "knowledge_retrieval": [],
        "business_impact": {},
        "root_cause": {},
        "recommendations": []
    }
    
    # If LangGraph isn't installed yet or fails, run state nodes sequentially (safe fallback)
    if not HAS_LANGGRAPH:
        print("[Agentic Engine] Falling back to sequential execution (LangGraph not fully imported).")
        s = initial_state.copy()
        s.update(planner_node(s))
        s.update(log_analysis_node(s))
        s.update(knowledge_retrieval_node(s))
        s.update(business_impact_node(s))
        s.update(root_cause_node(s))
        s.update(recommendation_node(s))
        return s
        
    try:
        # Build LangGraph graph structure
        builder = StateGraph(AgentState)
        
        # Define Nodes
        builder.add_node("planner", planner_node)
        builder.add_node("log_analyst", log_analysis_node)
        builder.add_node("knowledge_retriever", knowledge_retrieval_node)
        builder.add_node("business_impact", business_impact_node)
        builder.add_node("root_cause", root_cause_node)
        builder.add_node("recommendation_generator", recommendation_node)
        
        # Declare flow links
        builder.set_entry_point("planner")
        builder.add_edge("planner", "log_analyst")
        builder.add_edge("planner", "knowledge_retriever")
        builder.add_edge("planner", "business_impact")
        
        # Parallel agent logs feed into root cause node
        builder.add_edge("log_analyst", "root_cause")
        builder.add_edge("knowledge_retriever", "root_cause")
        builder.add_edge("business_impact", "root_cause")
        
        builder.add_edge("root_cause", "recommendation_generator")
        builder.add_edge("recommendation_generator", END)
        
        app = builder.compile()
        return app.invoke(initial_state)
    except Exception as e:
        print(f"[Agentic Engine] LangGraph invoke error: {e}. Executing sequential fallback.")
        s = initial_state.copy()
        s.update(planner_node(s))
        s.update(log_analysis_node(s))
        s.update(knowledge_retrieval_node(s))
        s.update(business_impact_node(s))
        s.update(root_cause_node(s))
        s.update(recommendation_node(s))
        return s
