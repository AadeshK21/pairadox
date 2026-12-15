# BLINDSPOT — AI-Powered Predictive Productivity Assistant
link: https://radiant-baklava-b3852b.netlify.app/
**Team:** Pairadox  
**Track:** Productivity (iQOO Hackathon)  
**Tagline:** *See what others overlook.*

> Traditional task managers tell you *what* is due. **BLINDSPOT** predicts *what could go wrong next*, explains *why*, visualizes hidden task dependencies, and adapts your schedule in real time through **CHAOS MODE**.

---

## Core Experience: Capture → Predict → Adapt

1. **Smart Multimodal Capture (`Capture`)**
   - **Camera Scan:** Live camera capture (`getUserMedia`) or instant OCR simulation on handwritten notes & assignment sheets.
   - **Voice Input:** Browser `SpeechRecognition` + natural-language parser extracting deadlines, estimated hours, priority, and inferred dependencies.
   - **Document Upload & Manual Entry:** Local-first `.txt`/`.md`/syllabus parsing to convert unstructured information into structured commitments.

2. **Predictive Intelligence & Explainable Risk (`Predict`)**
   - Separates **hard deterministic deadlines** from **AI-estimated risk predictions**—never presenting speculative risks as guaranteed outcomes.
   - Models tasks as a **Directed Acyclic Graph (DAG)** to identify downstream bottlenecks, same-day deadline crunch, and daily capacity overloads.

3. **CHAOS MODE — Signature Feature (`Adapt`)**
   - Inject unexpected disruptions (*urgent assignment drops, deadline pulled forward 24h, surprise meeting, task overrun*).
   - Displays all 5 decision layers:
     1. **Affected Tasks**
     2. **Deadlines Now at Risk**
     3. **Dependency Cascade Path**
     4. **"If You Do Nothing" Consequence**
     5. **Before vs. After Optimized Schedule** with one-click **"Accept Revised Plan"** + mobile haptic alert (`navigator.vibrate`).

---

## Modular Architecture

```text
├── index.html   # Mobile-first dark command center UI (Dashboard, Graph, CHAOS MODE, Capture)
├── styles.css   # Deep-navy / cyan futuristic theme & responsive layout
├── app.js       # Predictive DAG risk engine, CHAOS MODE re-scheduler, & multimodal parsers
└── README.md    # Documentation & demo guide
```

---

## Quick Start (Zero Build Required)

1. Open `index.html` directly in any modern browser (or deploy the folder to **GitHub Pages** / **Netlify Drop** / **Vercel** in 60 seconds).
2. Follow the **60-Second Judge Walkthrough**:
   - **Command Center:** Review the pre-loaded Student Demo (*Wed Algorithms Assignment*, *Thu Midterm Exam*, *Fri Team Capstone*) and drag the **Daily Focus Availability** slider to watch conflict risk & workload bars update live.
   - **Dependency Graph:** Inspect the interactive SVG DAG and click any node to trace upstream prerequisites and downstream blockers.
   - **CHAOS MODE:** Click **Launch CHAOS MODE**, keep or customize a disruption (e.g., *Urgent Systems Lab Report due Tomorrow*), hit **Simulate Chaos Impact & Replan**, compare **Before vs. After**, and click **Accept Revised Plan**.
   - **Smart Capture:** Test Camera Scan, Voice Input, or Document Upload to extract a new task with inferred dependencies.
