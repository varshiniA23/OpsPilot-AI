import re


def analyze_incident(incident):

    logs = incident.logs.lower()


    root_cause = "Unknown"

    confidence = 60


    if "database" in logs or "timeout" in logs:
        root_cause = "Database connection failure"
        confidence = 90


    elif "memory" in logs:
        root_cause = "Memory exhaustion issue"
        confidence = 85


    elif "access denied" in logs:
        root_cause = "Permission configuration issue"
        confidence = 88


    recommendations = []


    if "database" in root_cause.lower():

        recommendations.append(
        {
          "id":"REC-1",
          "action":"Restart Database Service",
          "confidence":92,
          "risk":"LOW",
          "reasoning":
          "Database timeout pattern detected in logs"
        })


    else:

        recommendations.append(
        {
          "id":"REC-1",
          "action":"Investigate Service Logs",
          "confidence":70,
          "risk":"MEDIUM",
          "reasoning":
          "AI detected abnormal service behaviour"
        })


    return {

        "rootCause":root_cause,

        "confidence":confidence,

        "recommendations":recommendations

    }