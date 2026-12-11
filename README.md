<div align="center">

# Elevate Labs DevOps Internship — Task 2: Jenkins CI/CD Pipeline

**Automated Container Build, Isolated Test Execution & Docker Hub Deployment via Declarative Jenkinsfile**

[![Jenkins](https://img.shields.io/badge/Jenkins-2.580.3_LTS-D24939?style=for-the-badge&logo=jenkins&logoColor=white)](https://www.jenkins.io/)
[![Docker](https://img.shields.io/badge/Docker_Engine-WSL2_Native-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://hub.docker.com/r/osmanahmedkhan/jenkins-cicd-demo-app)
[![Node.js](https://img.shields.io/badge/Node.js-22_Alpine-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Ubuntu](https://img.shields.io/badge/Ubuntu-26.04.1_LTS_%28WSL2%29-E95420?style=for-the-badge&logo=ubuntu&logoColor=white)](https://ubuntu.com/)

</div>

---

## Table of Contents

- [Executive Summary](#executive-summary)
- [CI/CD Architecture & Stage Breakdown](#cicd-architecture--stage-breakdown)
- [Repository Structure](#repository-structure)
- [Application Endpoints](#application-endpoints)
- [Engineering & Troubleshooting Log](#engineering--troubleshooting-log)
- [Verification Evidence](#verification-evidence)
- [Quick Start — Pull & Run the Published Image](#quick-start--pull--run-the-published-image)

---

## Executive Summary

This repository implements an end-to-end **Continuous Integration and Continuous Deployment (CI/CD)** pipeline for a containerized **Node.js 22** REST microservice (`jenkins-cicd-demo-app`) using **Jenkins 2.580.3** and native **Docker Engine** on **WSL2 (Ubuntu 26.04.1 LTS)**.

Rather than relying on short-lived cloud credits or paid desktop licensing, the CI/CD controller and container runtime run permanently on a local Linux subsystem with zero recurring infrastructure cost. Every commit pushed to `main` is automatically detected by Jenkins (`Poll SCM`), built into a multi-tagged Docker image (`:latest` and `:build-<BUILD_NUMBER>`), validated against automated HTTP integration tests inside an ephemeral `node:22-alpine` container, and published to **Docker Hub**.

---

## CI/CD Architecture & Stage Breakdown

```text
GitHub (main branch)
       │
       ▼  Poll SCM (H/2 * * * *)
┌─────────────────────────────────────────────────────────────────────────┐
│                    Jenkins 2.580.3 Declarative Pipeline                 │
│                                                                         │
│  [1. Checkout] ──► [2. Build] ────────► [3. Test] ────────► [4. Deploy] │
│   git checkout      docker build         docker run          docker     │
│   origin/main       :latest &            node:22-alpine      login &    │
│                     :build-<N>           node --test         push       │
└─────────────────────────────────────────────────────────────────────────┘
                                                                   │
                                                                   ▼
                                           Docker Hub (osmanahmedkhan/
                                           jenkins-cicd-demo-app)
```

| Stage | Execution Mechanism | Verification & Artifacts |
| :--- | :--- | :--- |
| **1. Checkout** | `checkout scm` from `https://github.com/OsmanAhmedKhan/elevate-labs-task-2.git` (`*/main`) | Checks out exact commit SHA (`391071a` in Build #2) into `/var/lib/jenkins/workspace/elevate-labs-task-2-pipeline` |
| **2. Build** | `docker build -t osmanahmedkhan/jenkins-cicd-demo-app:latest -t osmanahmedkhan/jenkins-cicd-demo-app:build-${BUILD_NUMBER} .` | Produces layered `node:22-alpine` production image tagged with both `:latest` and immutable `:build-2` |
| **3. Test** | `docker run --rm -v "${WORKSPACE}:/workspace" -w /workspace node:22-alpine node --test` | Executes native Node.js test runner in an isolated container (`tests 2`, `pass 2`, `fail 0`) |
| **4. Deploy** | `withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials', ...)])` + `docker push` | Authenticates via scoped Docker Hub PAT, pushes `:latest` & `:build-2`, and runs `docker logout` in `post` |

---

## Repository Structure

```text
elevate-labs-task-2/
├── .dockerignore                     # Excludes local, Git, and doc files from Docker build context
├── .gitignore                        # Excludes `node_modules/`, env files, and local artifacts
├── Dockerfile                        # Multi-tag production image definition (`node:22-alpine`)
├── Jenkinsfile                       # 4-stage declarative CI/CD pipeline (`Checkout -> Build -> Test -> Deploy`)
├── README.md                         # Full architecture, engineering log, and verification documentation
├── package.json                      # Application metadata and `start` / `test` scripts
├── screenshots/
│   ├── dockerhub-tags.jpeg           # Published `:latest` and `:build-2` tags on Docker Hub
│   ├── jenkins-console-output.jpeg   # Full Jenkins Build #2 console execution log
│   ├── jenkins-pipeline-success.jpeg # Passing Jenkins Stage View across all 4 stages
│   └── repo-structure.jpeg           # Committed repository layout on GitHub
├── src/
│   └── server.js                     # Zero-dependency Node.js 22 HTTP server (`/` and `/health`)
└── test/
    └── server.test.js                # Automated HTTP integration tests (`node:test`)
```

---

## Application Endpoints

| Method | Endpoint | Description | Expected Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Service metadata and deployment status payload | `200 OK` JSON welcome response |
| `GET` | `/health` | Container liveness & readiness health probe | `200 OK` `{"status":"ok", ...}` |

---

## Engineering & Troubleshooting Log

1. **Permanent Zero-Cost Linux Host (WSL2 Ubuntu 26.04.1 LTS):**
   - Configured WSL2 with `systemd` enabled, OpenJDK 21 (`openjdk-21-jre`), Jenkins `2.580.3` via the official Debian LTS keyring, and native Docker Engine (`docker.io`) without requiring Docker Desktop.
   - Granted the `jenkins` service user access to `/var/run/docker.sock` via `sudo usermod -aG docker jenkins` followed by `sudo systemctl restart jenkins`.

2. **Root-Cause Resolution (Build #1 → Build #2):**
   - **Symptom (Build #1):** `Checkout` and `Build` succeeded, but `Test` failed with `exit code 127: node: not found` because the Node.js runtime was not installed directly on the Ubuntu host.
   - **Resolution (Build #2):** Updated the `Test` stage in `Jenkinsfile` (`391071a`) to mount `${WORKSPACE}` into an ephemeral `node:22-alpine` container and run `node --test`. This kept the Jenkins host dependency-free and guaranteed parity with the production container runtime.

3. **Credential & Session Hygiene:**
   - Configured a scoped Docker Hub Personal Access Token (Read & Write) under Jenkins Global Credentials (ID: `dockerhub-credentials`) using `--password-stdin` and enforced `docker logout || true` in the declarative `post { always { ... } }` block.

---

## Verification Evidence

### 1. Jenkins Pipeline Job & Successful Build #2
![Jenkins Pipeline Success](./screenshots/jenkins-pipeline-success.jpeg)

### 2. Jenkins Build #2 Console Output (`Checkout` → `Build` → `Test` → `Deploy`)
![Jenkins Console Output](./screenshots/jenkins-console-output.jpeg)

### 3. Docker Hub Published Image Tags (`latest` & `build-2`)
![Docker Hub Tags](./screenshots/dockerhub-tags.jpeg)

### 4. GitHub Repository Structure
![GitHub Repository Structure](./screenshots/repo-structure.jpeg)

---

## Quick Start — Pull & Run the Published Image

```bash
# Pull the latest automated build from Docker Hub
docker pull osmanahmedkhan/jenkins-cicd-demo-app:latest

# Run the container locally on port 3000
docker run -d -p 3000:3000 --name jenkins-cicd-demo osmanahmedkhan/jenkins-cicd-demo-app:latest

# Verify endpoints
curl http://localhost:3000/
curl http://localhost:3000/health
```

---

<div align="center">

<b>O S M A N &nbsp; A H M E D &nbsp; K H A N</b><br />
<sub>Software Development &nbsp;·&nbsp; Cloud Systems &nbsp;·&nbsp; AI & ML</sub>

<p align="center">
  <a href="https://osmankhan.pages.dev"><img src="https://img.shields.io/badge/PORTFOLIO-osmankhan.pages.dev-2563EB?style=for-the-badge&labelColor=0D1117&logo=cloudflare&logoColor=white" alt="Portfolio" /></a>
  <a href="https://github.com/OsmanAhmedKhan"><img src="https://img.shields.io/badge/GITHUB-OsmanAhmedKhan-24292F?style=for-the-badge&labelColor=0D1117&logo=github&logoColor=white" alt="GitHub" /></a>
  <a href="https://linkedin.com/in/osman-ahmedkhan"><img src="https://img.shields.io/badge/LINKEDIN-osman--ahmedkhan-0A66C2?style=for-the-badge&labelColor=0D1117&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
  <a href="https://ko-fi.com/osmanahmedkhan"><img src="https://img.shields.io/badge/KO--FI-SUPPORT_MY_WORK-FF5E5B?style=for-the-badge&labelColor=0D1117&logo=ko-fi&logoColor=white" alt="Ko-Fi" /></a>
</p>

<p align="center">
  <sub><a href="https://osmankhan.pages.dev">🌐 Portfolio</a> &nbsp;•&nbsp; <a href="https://linkedin.com/in/osman-ahmedkhan">💼 Experience</a> &nbsp;•&nbsp; <a href="mailto:osmanahkhan@gmail.com">✉️ Contact</a> &nbsp;•&nbsp; <a href="https://ko-fi.com/osmanahmedkhan">☕ Support</a></sub>
</p>

<p align="center">
  <a href="https://osmankhan.pages.dev"><img src="https://img.shields.io/badge/DESIGNED_%26_ENGINEERED_BY-OSMAN_AHMED_KHAN-0D1117?style=flat-square&labelColor=161B22&logo=github&logoColor=white" alt="Author" /></a>
  <img src="https://img.shields.io/badge/RIGHTS-ALL_RIGHTS_RESERVED-0D1117?style=flat-square&labelColor=161B22" alt="Rights" />
</p>

</div>