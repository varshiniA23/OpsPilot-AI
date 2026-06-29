# OpsPilot AI: Agentic Decision Intelligence Platform

OpsPilot AI is a modern, agentic diagnostic and decision intelligence platform designed for SREs (Site Reliability Engineers). It integrates a React-based frontend control center with a FastAPI backend featuring a multi-agent diagnostic workflow built on LangGraph and Google Gemini.

---

## 🏗️ Project Architecture

The repository is structured as a monorepo containing two main directories:

*   **`frontend/`**: A responsive, premium SRE Dashboard powered by React 19 and Vite. It utilizes inline CSS styles and a customized global design system (`index.css`) for high-fidelity animations, logs visualization, and incident simulation.
*   **`backend/`**: A FastAPI application implementing LangGraph multi-agent systems to analyze logs, retrieve SOPs/runbooks, assess business impact, determine root cause, and generate recommended actions for SRE approval.

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
*   [Node.js](https://nodejs.org/) (v18+) and npm
*   [Python](https://www.python.org/) (v3.9+)

---

### 1. Backend Setup & Run

The backend serves the REST API on port `8000`. It utilizes a SQLite database (`opspilot.db`) created dynamically at startup.

1.  **Navigate to the backend directory**:
    ```bash
    cd backend
    ```

2.  **Create and activate a virtual environment**:
    *   **PowerShell**:
        ```powershell
        python -m venv venv
        .\venv\Scripts\Activate.ps1
        ```
    *   **Command Prompt (cmd)**:
        ```cmd
        python -m venv venv
        .\venv\Scripts\activate.bat
        ```
    *   **macOS / Linux**:
        ```bash
        python3 -m venv venv
        source venv/bin/activate
        ```

3.  **Install dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

4.  **Set up Environment Variables (Optional but recommended)**:
    If you want the backend to query Google Gemini for analysis, set your `GEMINI_API_KEY`:
    *   **PowerShell**:
        ```powershell
        $env:GEMINI_API_KEY="your_gemini_api_key"
        ```
    *   **Command Prompt**:
        ```cmd
        set GEMINI_API_KEY="your_gemini_api_key"
        ```
    *(Note: If the key is not provided, the backend falls back to standard mock responses and sequential execution path smoothly).*

5.  **Start the server**:
    ```bash
    uvicorn app.main:app --reload --port 8000
    ```
    *   **Swagger API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
    *   **Base URL**: [http://localhost:8000/](http://localhost:8000/)

---

### 2. Frontend Setup & Run

The frontend is built with React 19 and runs locally using Vite's development server.

1.  **Navigate to the frontend directory**:
    ```bash
    cd frontend
    ```

2.  **Install npm packages**:
    ```bash
    npm install
    ```

3.  **Run the development server**:
    ```bash
    npm run dev
    ```

4.  **Open the dashboard**:
    Navigate to the local address output by Vite (usually [http://localhost:5173](http://localhost:5173)).

---

## 🤖 The Agentic Workflow

When an incident is ingested or selected, a multi-agent workspace runs in the backend consisting of:

1.  **Planner Agent**: Maps the incident telemetry and delegates tasks to domain agents.
2.  **Log Analyst Agent**: Parses runtime logs to identify exceptions or memory thresholds.
3.  **Knowledge Retriever Agent**: Performs RAG lookup against standard runbooks/SOPs.
4.  **Impact Assessor Agent**: Evaluates business severity, revenue risk, and user impact.
5.  **Root Cause Analyzer**: Synthesizes inputs from parallel agents to diagnose the primary cause.
6.  **Action Generator Agent**: Recommends human-approvable commands (e.g., Kubernetes rollout commands).
