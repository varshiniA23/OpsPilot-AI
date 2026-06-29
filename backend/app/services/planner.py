from app.services.agents import run_agents_workflow

def analyze_incident(incident):
    incident_data = {
        "id": incident.id,
        "title": incident.title,
        "service": incident.service,
        "severity": incident.severity,
        "logs": incident.logs,
        "description": incident.description
    }
    
    # Execute the LangGraph orchestrated agent workflow
    result = run_agents_workflow(incident_data)
    
    root_cause = result.get("root_cause", {}).get("cause", "Unknown failure details")
    confidence = result.get("root_cause", {}).get("confidence", 70)
    recommendations = result.get("recommendations", [])
    
    return {
        "rootCause": root_cause,
        "confidence": confidence,
        "recommendations": recommendations
    }