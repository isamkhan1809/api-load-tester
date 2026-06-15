<div align="center">

![Waving Banner](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=200&section=header&text=API%20Load%20Tester&fontSize=52&fontColor=fff&animation=twinkling&desc=Concurrent%20Users%20%7C%20Latency%20Percentiles%20%7C%20Visual%20Report&descSize=18&descAlignY=75)

<a href="https://git.io/typing-svg">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=22&pause=1000&color=6C63FF&center=true&vCenter=true&width=600&lines=API+Load+Tester;asyncio+%7C+httpx+%7C+Concurrent+Testing;P50+%7C+P95+%7C+P99+Latency+Percentiles;FastAPI+%2B+React+%7C+Visual+Performance+Report" alt="Typing SVG" />
</a>

<br/>

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-4.4-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-00D4AA?style=for-the-badge)

</div>

---

## ⚡ Features

- **Concurrent Load Testing** — simulate up to 100 virtual users simultaneously
- **Ramp-Up Control** — gradually increase load to mimic real traffic
- **Latency Percentiles** — P50, P75, P90, P95, P99 breakdown
- **Visual Dashboard** — live charts powered by Chart.js (line, bar, doughnut)
- **Performance Grade** — A/B/C/D/F rating based on P95 latency and error rate
- **Status Code Distribution** — donut chart showing 2xx, 4xx, 5xx splits
- **Timeline Analysis** — per-second latency and RPS over the test duration
- **Latency Histogram** — bucket distribution for at-a-glance shape analysis
- **Recommendations Engine** — actionable advice based on your results
- **Raw Results Table** — inspect the last 100 individual requests
- **Quick Test Mode** — 5-second, 10-user sanity check in one click
- **Supports GET, POST, PUT, PATCH, DELETE** with custom headers and JSON body

---

## ⚠️ Safety Disclaimer

> **You are solely responsible for ensuring you have explicit written permission to load test any target URL.**
>
> Unauthorized load testing may violate:
> - Computer Fraud and Abuse Act (CFAA) and equivalent laws
> - Target API terms of service
> - Cloud provider acceptable use policies
>
> **Only run load tests against APIs you own or operate, or against APIs where you have clear written authorization from the owner.**
>
> Built-in safety caps: max 100 concurrent users, max 60-second duration per test.

---

## 🚀 Installation

### Prerequisites

- Python 3.11+
- Node.js 18+
- npm or yarn

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🛠️ Usage

1. **Enter the target URL** (must start with `http://` or `https://`)
2. **Choose HTTP method** (GET / POST / PUT / PATCH / DELETE)
3. **Add request headers** (e.g. `Authorization: Bearer <token>`)
4. **Set concurrent users** (1–100) using the slider
5. **Set test duration** (5–60 seconds)
6. **Set ramp-up time** to gradually spin up users
7. Click **▶ Run Load Test** — or **⚡ Quick Test** for a 5s sanity check
8. Review the **performance grade**, **latency charts**, **recommendations**, and **raw results**

### Example: Test a public API

```
URL:     https://httpbin.org/get
Method:  GET
Users:   20
Duration: 30s
Ramp-up:  5s
```

---

## 🏗️ Architecture

```
api-load-tester/
├── backend/
│   ├── main.py              # FastAPI app — /test, /test/quick, /health
│   ├── tester/
│   │   ├── runner.py        # asyncio + httpx concurrent load engine
│   │   ├── metrics.py       # Percentile calculations & aggregation
│   │   └── reporter.py      # Grade, recommendations, histogram
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx          # React UI — form, charts, results
│       └── App.css          # Dark-theme styles
└── README.md
```

### Backend API

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Health check |
| `/test` | POST | Full load test (up to 100 users, 60s) |
| `/test/quick` | POST | Quick test (10 users, 5s) |

### Performance Grading

| Grade | P95 Latency | Error Rate |
|---|---|---|
| **A** | < 200ms | < 1% |
| **B** | < 500ms | < 5% |
| **C** | < 1000ms | < 10% |
| **D** | < 2000ms | < 20% |
| **F** | ≥ 2000ms | ≥ 20% |

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| Backend runtime | Python 3.11 + asyncio |
| HTTP client | httpx (async) |
| API framework | FastAPI |
| Frontend | React 18 + Vite |
| Charts | Chart.js 4 + react-chartjs-2 |
| HTTP requests (UI) | axios |

---

<div align="center">

![Waving Footer](https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=120&section=footer)

</div>
