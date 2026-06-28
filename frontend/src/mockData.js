// OpsPilot AI Mock Datasets
// High-fidelity data simulating real-world production incident contexts

export const mockIncidents = [
  {
    id: "INC-2026-904",
    title: "Database Transaction Lockup on Core Order DB",
    service: "order-service",
    severity: "CRITICAL",
    status: "ACTIVE",
    timestamp: "2026-06-28T16:42:15Z",
    assignedTo: "Sarah Jenkins (SRE)",
    description: "Database latency spiked to >12s, resulting in widespread transaction failures on the order processing pipeline. Connection pool utilization is at 100%.",
    affectedUsers: 1420,
    impactScore: 9.4,
    metrics: {
      cpu: "98%",
      memory: "82%",
      latency: "14,200ms",
      errorRate: "68.4%"
    },
    logs: `2026-06-28 16:42:15.021 ERROR [order-service] [req-f739] ConnectionTimeoutException: Postgres Pool connection request timed out after 5000ms
2026-06-28 16:42:15.152 WARN  [order-service] [req-d820] Slow query detected: SELECT * FROM orders WHERE status = 'PENDING' FOR UPDATE (Elapsed: 12.04s)
2026-06-28 16:42:15.340 ERROR [postgres-db-0] PostgreSQL Database: LOCK DETECTED - Process 4022 waiting for ShareLock on transaction 827110; blocked by Process 3918
2026-06-28 16:42:15.341 DETAIL [postgres-db-0] Process 3918 holds ExclusiveLock on relation "orders_id_pkey" of database "prod_orders"
2026-06-28 16:42:16.890 FATAL [order-service] [req-e331] OutOfConnectionsException: Connection pool exhausted. Current active: 100, pending: 450`,
    slackThread: [
      { sender: "OpsBot", time: "16:42", message: "🚨 ALERT: P1 - Latency for 'order-service' is 14.2s (Threshold: 1.5s)" },
      { sender: "Sarah J.", time: "16:43", message: "Taking a look. The connection pool seems exhausted. Looking at PGAdmin now..." },
      { sender: "Dave M. (DBA)", time: "16:44", message: "Seeing a bunch of blocked sessions on orders table. Process 3918 appears to be holding a transaction open for a batch billing run that went rogue." },
      { sender: "Sarah J.", time: "16:46", message: "Is it safe to kill that session? Or should we throttle incoming traffic first?" }
    ],
    jiraTicket: {
      key: "OPS-8201",
      summary: "Database lockup on orders postgres instance due to blocked batch query",
      reporter: "SRE-Automations",
      created: "10 mins ago",
      comments: 3
    },
    runbooks: [
      {
        name: "PostgreSQL Deadlock Remediation SOP",
        source: "Confluence / SRE-KB-281",
        steps: [
          "Identify blocking session PID using SELECT pid, pg_blocking_pids(pid) FROM pg_stat_activity.",
          "Terminate the blocking query gracefully using pg_cancel_backend(pid).",
          "If unresponsive after 30s, force terminate using pg_terminate_backend(pid).",
          "Confirm locks are released by checking pg_locks."
        ]
      }
    ],
    historicalIncidents: [
      {
        id: "INC-2026-441",
        title: "Deadlock on Users Table during peak migration",
        resolvedAt: "2026-05-12",
        remediation: "Terminated blocking query PID 1022, rescheduled migration script to low-traffic hours.",
        effectiveness: "HIGH (Resolved in 4 mins)"
      },
      {
        id: "INC-2025-992",
        title: "Billing DB Lockup during Black Friday sale",
        resolvedAt: "2025-11-28",
        remediation: "Killed blocking process, temporarily scaled up database read replica nodes.",
        effectiveness: "MEDIUM (Resolved in 18 mins, database suffered brief packet loss)"
      }
    ],
    recommendations: [
      {
        id: "REC-904-1",
        action: "Terminate Blocked Query",
        description: "Execute a command to terminate the transaction query holding the ExclusiveLock on the orders table. This will immediately free up the connection pool.",
        confidence: 96,
        risk: "LOW",
        reasoning: "Process 3918 ( rogue batch worker ) holds an ExclusiveLock on the 'orders' primary key index and has been idle in transaction for 18 minutes, blocking 42 other connection threads. Terminating it is safe and will restore instant database throughput.",
        command: "SELECT pg_terminate_backend(3918);",
        references: ["PostgreSQL Deadlock Remediation SOP (Step 3)", "Slack Thread: Dave M. 'rogue billing run'"],
        executedLogs: `Running SQL command on production order DB...
Executing: SELECT pg_terminate_backend(3918);
Result: pg_terminate_backend | true
(1 row affected)
Checking locks... No blocking locks found.
Checking active connections... Active dropped to 12. Pool usage: 12%
Incident resolved. Connection pool latency recovered to 42ms.`
      },
      {
        id: "REC-904-2",
        action: "Scale Reader Replicas",
        description: "Scale DB reader instances from 2 to 4 nodes to relieve query pressure on the primary node.",
        confidence: 65,
        risk: "MEDIUM",
        reasoning: "While scaling up the read replicas will relieve read-traffic pressure, it will not release the ExclusiveLock held by Process 3918 on the primary node, which blocks write operations.",
        command: "aws rds modify-db-instance --db-instance-identifier order-db-primary --apply-immediately",
        references: ["Billing DB Lockup SOP"],
        executedLogs: `Modifying RDS instances...
Request sent successfully. Pending RDS cluster update...
Note: Replica provisioning will take approx. 4-6 minutes and will not immediately resolve the active lock.`
      },
      {
        id: "REC-904-3",
        action: "Restart Order Database Service",
        description: "Trigger a hard failover / reboot of the Primary PostgreSQL instance.",
        confidence: 35,
        risk: "HIGH",
        reasoning: "Rebooting the database will terminate the locks, but will cause 2-3 minutes of complete service blackout and potential data corruption for transactions currently in flight.",
        command: "aws rds reboot-db-instance --db-instance-identifier order-db-primary --force-failover",
        references: ["Disaster Recovery Manual Section 4.2"],
        executedLogs: `Rebooting RDS instance with force failover...
RDS cluster status: REBOOTING
Alert: Connection lost to order database. order-service failing health checks.
SLA violation triggered. Failover finished after 152 seconds. Services back online.`
      }
    ]
  },
  {
    id: "INC-2026-905",
    title: "Auth Service API Latency Spike (HTTP 504)",
    service: "auth-service",
    severity: "HIGH",
    status: "ACTIVE",
    timestamp: "2026-06-28T16:50:00Z",
    assignedTo: "Marcus Chen (SRE)",
    description: "The authentication service is throwing HTTP 504 Gateway Timeouts on OAuth validation routes. Customers are unable to login. Average latency is at 6.8s.",
    affectedUsers: 3820,
    impactScore: 8.9,
    metrics: {
      cpu: "42%",
      memory: "94%",
      latency: "6,800ms",
      errorRate: "41.2%"
    },
    logs: `2026-06-28 16:50:01.002 INFO  [gateway-envoy] [req-auth-01] Route: /oauth/token - Request forwarded to auth-service-pod-99
2026-06-28 16:50:07.004 ERROR [gateway-envoy] [req-auth-01] Timeout reading upstream server (auth-service-pod-99) after 6000ms
2026-06-28 16:50:07.120 WARN  [auth-service] [node-worker-2] Thread starvation detected. Event loop delay: 5821ms. Memory pressure: Heap usage 94% (Limit: 512MB)
2026-06-28 16:50:07.391 FATAL [auth-service] JS Heap Out Of Memory: GC limits exceeded. Pod restart counter: 14.
2026-06-28 16:50:08.015 WARN  [kubernetes-cluster-agent] Pod auth-service-pod-99 status changed to CRASH_LOOP_BACK_OFF`,
    slackThread: [
      { sender: "StatusBot", time: "16:50", message: "⚠️ Web Application Login failures spike: 42% failed login requests in last 5m." },
      { sender: "Marcus C.", time: "16:51", message: "Auth service seems stuck in CrashLoopBackOff. It's using up memory fast. Did we deploy something recently?" },
      { sender: "Emma L. (Dev)", time: "16:52", message: "We shipped a patch (v1.4.12-patch2) 30 minutes ago to add security scanning to user sessions. Wait, looking at the code, we are caching session tokens in-memory without a TTL!" },
      { sender: "Marcus C.", time: "16:53", message: "Ah, that would cause a major memory leak under current login load." }
    ],
    jiraTicket: {
      key: "AUTH-1902",
      summary: "Auth-service Memory Leak / Latency Spike following v1.4.12-patch2",
      reporter: "SRE-Automations",
      created: "2 mins ago",
      comments: 1
    },
    runbooks: [
      {
        name: "Kubernetes Memory Leak Rollback Guideline",
        source: "Confluence / K8S-RECOVERY",
        steps: [
          "Identify recently deployed deployment revisions using kubectl rollout history.",
          "Perform rollback to the last stable deployment using kubectl rollout undo.",
          "Scale up pod replica counts during the rollback process if traffic is high."
        ]
      }
    ],
    historicalIncidents: [
      {
        id: "INC-2026-102",
        title: "Auth Service In-Memory Session Leak",
        resolvedAt: "2026-02-14",
        remediation: "Rolled back security scanning patch and increased CPU allocation.",
        effectiveness: "HIGH (Resolved in 3 mins via rollback)"
      }
    ],
    recommendations: [
      {
        id: "REC-905-1",
        action: "Rollback to Release v1.4.11",
        description: "Roll back the auth-service deployment to the previous stable release version (v1.4.11) which does not contain the in-memory session leak.",
        confidence: 94,
        risk: "LOW",
        reasoning: "The memory leak was introduced in the recent patch v1.4.12-patch2. Rolling back to v1.4.11 will immediately stop the crash loop and restore token validation stability. There are no schema migrations associated with this patch.",
        command: "kubectl rollout undo deployment/auth-service -n core-services",
        references: ["Kubernetes Memory Leak Rollback Guideline (Step 2)", "Slack Thread: Emma L. 'caching without TTL'"],
        executedLogs: `Initiating deployment rollback...
Executing: kubectl rollout undo deployment/auth-service -n core-services
deployment.apps/auth-service rolled back
Waiting for new pods to spin up...
auth-service-pod-100 (v1.4.11) - Running (Healthy)
auth-service-pod-101 (v1.4.11) - Running (Healthy)
Terminating auth-service-pod-99...
Checking memory consumption... Stable at 38%
Latencies restored: Avg 45ms. Incident resolved.`
      },
      {
        id: "REC-905-2",
        action: "Scale Out Auth Service Pods",
        description: "Increase replica count from 3 pods to 8 pods to distribute the session leak load.",
        confidence: 58,
        risk: "LOW",
        reasoning: "Scaling out replicas will delay the OOM crashes by distributing traffic across more pods, but they will eventually leak memory and crash. This is a temporary stopgap, not a root cause resolution.",
        command: "kubectl scale deployment/auth-service --replicas=8 -n core-services",
        references: ["Kubernetes Memory Leak Rollback Guideline (Step 3)"],
        executedLogs: `Scaling auth-service replicas to 8...
Deployment scaled. Provisioning 5 new pods...
Pods running. CPU/Memory load distributed.
Warning: Memory usage is still slowly rising on all pods. Out of Memory crashes expected within 45 minutes.`
      }
    ]
  },
  {
    id: "INC-2026-906",
    title: "AWS S3 Image Assets Upload Outage",
    service: "asset-service",
    severity: "MEDIUM",
    status: "ACTIVE",
    timestamp: "2026-06-28T16:55:00Z",
    assignedTo: "Marcus Chen (SRE)",
    description: "Web app is failing to upload customer profile and verification documents. Gateway reports AWS S3 AccessDenied errors.",
    affectedUsers: 340,
    impactScore: 5.2,
    metrics: {
      cpu: "12%",
      memory: "24%",
      latency: "820ms",
      errorRate: "92.0%"
    },
    logs: `2026-06-28 16:55:01.092 ERROR [asset-service] [req-up-04] UploadFailedException: Failed to upload key 'avatars/usr_10294.jpg' to bucket 'prod-customer-assets'
2026-06-28 16:55:01.093 DETAIL [asset-service] com.amazonaws.services.s3.model.AmazonS3Exception: Access Denied (Service: Amazon S3; Status Code: 403; Error Code: AccessDenied)
2026-06-28 16:55:03.491 ERROR [asset-service] IAM role 'asset-service-executor-role' is not authorized to perform: s3:PutObject on resource 'arn:aws:s3:::prod-customer-assets/avatars/*'`,
    slackThread: [
      { sender: "SRE-Alerts", time: "16:55", message: "⚠️ Upload error rate for asset-service spiked to 92%" },
      { sender: "Marcus C.", time: "16:56", message: "S3 upload is throwing Access Denied. Did someone modify IAM roles?" },
      { sender: "Toby S. (Security)", time: "16:57", message: "I pushed an IAM clean up script earlier to remove unused permissions. Wait, did the role name match?" }
    ],
    jiraTicket: {
      key: "SEC-4819",
      summary: "S3 uploads failing due to IAM policy misconfiguration",
      reporter: "SRE-Automations",
      created: "1 min ago",
      comments: 0
    },
    runbooks: [
      {
        name: "AWS IAM Policy Recovery SOP",
        source: "Confluence / AWS-SECURITY",
        steps: [
          "Check CloudTrail logs for recent IAM policy modifications.",
          "Identify IAM policy change revisions.",
          "Apply the backup/original policy via Terraform or AWS CLI."
        ]
      }
    ],
    historicalIncidents: [
      {
        id: "INC-2025-012",
        title: "S3 bucket encryption keys rotated - access denied",
        resolvedAt: "2025-01-12",
        remediation: "Restored KMS Key permissions to role.",
        effectiveness: "HIGH"
      }
    ],
    recommendations: [
      {
        id: "REC-906-1",
        action: "Restore IAM S3 PutObject Permission",
        description: "Re-apply the s3:PutObject permission block to the IAM Role 'asset-service-executor-role' policy definition.",
        confidence: 98,
        risk: "LOW",
        reasoning: "CloudTrail logs confirm Toby's IAM clean-up script removed the S3 PutObject permission block. Re-attaching the original IAM policy will restore immediate access. This action has zero downtime.",
        command: "aws iam put-role-policy --role-name asset-service-executor-role --policy-name S3AccessPolicy --policy-document file:///policies/s3-upload-policy.json",
        references: ["AWS IAM Policy Recovery SOP (Step 3)", "Slack Thread: Toby S. 'IAM clean up script'"],
        executedLogs: `Applying IAM policy update...
Executing: aws iam put-role-policy --role-name asset-service-executor-role ...
IAM policy updated. Propagating policy changes across AWS regions (typically takes 10s)...
IAM synchronization complete.
Retrying uploads on asset-service...
Upload attempt 1: SUCCESS (200 OK)
Upload attempt 2: SUCCESS (200 OK)
Error rate: 0.0%. S3 Access Restored.`
      }
    ]
  }
];

export const mockHistory = [
  {
    id: "INC-2026-880",
    title: "Expired TLS Certificate on auth.company.com",
    service: "gateway-service",
    severity: "CRITICAL",
    resolvedAt: "2026-06-20",
    rootCause: "Let's Encrypt certificate renewal cronjob failed due to port blocking.",
    resolution: "Renewed certificate manually and updated cronjob script to use DNS-01 challenge.",
    duration: "42 mins",
    leadAgent: "PlannerAgent -> CertificateManagerAgent",
    confidence: "99%"
  },
  {
    id: "INC-2026-814",
    title: "Redis Cache Eviction Storm due to low memory",
    service: "cache-service",
    severity: "HIGH",
    resolvedAt: "2026-06-15",
    rootCause: "Memory limit set too low for cache, key evictions triggered CPU spike.",
    resolution: "Updated AWS ElastiCache parameter group to volatile-lru and increased memory size.",
    duration: "24 mins",
    leadAgent: "PlannerAgent -> AWSManagerAgent",
    confidence: "88%"
  },
  {
    id: "INC-2026-790",
    title: "Stripe API Webhook Signature Failure",
    service: "payment-service",
    severity: "MEDIUM",
    resolvedAt: "2026-06-02",
    rootCause: "Stripe rotated their webhook signing secrets, payment-service environment variables were stale.",
    resolution: "Injected updated webhook secret into AWS Secrets Manager and restarted payment service pods.",
    duration: "15 mins",
    leadAgent: "PlannerAgent -> SecretRotatorAgent",
    confidence: "94%"
  }
];

export const agentStepsTemplates = {
  "INC-2026-904": [
    { time: "16:42:18", agent: "Planner Agent", message: "Received critical alert INC-2026-904. Dispatching analysis tasks to specialists.", status: "completed" },
    { time: "16:42:20", agent: "Log Analyst Agent", message: "Parsing database server error logs. Detected OutOfConnectionsException and Postgres locking traces. Blocked process id is 3918.", status: "completed" },
    { time: "16:42:23", agent: "Knowledge Retriever Agent", message: "Searching historical incidents database and Confluence runbooks. Found related runbook: 'PostgreSQL Deadlock Remediation SOP'. Similar incident INC-2026-441 resolved by terminating query.", status: "completed" },
    { time: "16:42:26", agent: "Impact Assessor Agent", message: "Evaluating telemetry logs. Determined 1,420 users impacted. Current business transaction loss: $420/min. Business impact rating: CRITICAL (9.4/10).", status: "completed" },
    { time: "16:42:28", agent: "Action Generator Agent", message: "Analyzing options. Generated 3 remediation actions. Recommendation #1: Terminate Blocked Query (Confidence: 96%). Ready for operator approval.", status: "completed" }
  ],
  "INC-2026-905": [
    { time: "16:50:04", agent: "Planner Agent", message: "Initializing analysis for auth-service HTTP 504 outage.", status: "completed" },
    { time: "16:50:06", agent: "Log Analyst Agent", message: "Scanning auth-service logs. Found: OutOfMemoryError, Thread starvation, and CrashLoopBackOff status on auth-service-pod-99.", status: "completed" },
    { time: "16:50:09", agent: "Knowledge Retriever Agent", message: "Correlating system metrics with git deployment logs. Found commit v1.4.12-patch2 deployed 30m ago. SOP suggests rollback for immediate recovery.", status: "completed" },
    { time: "16:50:11", agent: "Impact Assessor Agent", message: "Current login failure rate: 41%. 3,820 customers blocked from logging in. Business impact rating: HIGH (8.9/10).", status: "completed" },
    { time: "16:50:14", agent: "Action Generator Agent", message: "Proposing rollback to last stable deployment v1.4.11 (Confidence: 94%). Proposing secondary scaling to 8 replicas (Confidence: 58%). Waiting for review.", status: "completed" }
  ],
  "INC-2026-906": [
    { time: "16:55:05", agent: "Planner Agent", message: "Triggered analysis for AWS S3 upload error spike.", status: "completed" },
    { time: "16:55:07", agent: "Log Analyst Agent", message: "Inspecting stack traces. AWS S3 AccessDenied (HTTP 403) detected on PutObject API calls.", status: "completed" },
    { time: "16:55:09", agent: "Knowledge Retriever Agent", message: "Scanning CloudTrail history. Detected IAM Policy change on role 'asset-service-executor-role' by user 'toby.s' at 16:53.", status: "completed" },
    { time: "16:55:11", agent: "Impact Assessor Agent", message: "Asset service profile upload failing. Affected users: 340. Business impact rating: MEDIUM (5.2/10).", status: "completed" },
    { time: "16:55:12", agent: "Action Generator Agent", message: "Formulated action path: restore IAM S3 PutObject permission (Confidence: 98%). Awaiting HITL approval.", status: "completed" }
  ]
};
