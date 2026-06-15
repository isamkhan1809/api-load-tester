"""
FastAPI backend for the API Load Tester.

⚠️  SAFETY NOTICE: You are responsible for ensuring you have explicit permission
to load test any target URL. Unauthorized load testing may violate laws and
terms of service. Only test APIs you own or have written authorization to test.
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from tester import LoadTestConfig, LoadTestRunner, calculate_metrics, generate_report

app = FastAPI(
    title="API Load Tester",
    description=(
        "Stress-test REST API endpoints and produce visual performance reports. "
        "⚠️ Only test APIs you have explicit permission to test."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Safety caps
MAX_CONCURRENT_USERS = 100
MAX_DURATION_SECONDS = 60


@app.get("/health")
async def health():
    return {"status": "ok", "message": "API Load Tester is running"}


@app.post("/test")
async def run_test(config: LoadTestConfig):
    """
    Run a full load test against the target URL.

    Safety caps: concurrent_users capped at 100, duration_seconds capped at 60.
    ⚠️ Only test APIs you own or have explicit written permission to test.
    """
    # Enforce safety caps
    config.concurrent_users = min(config.concurrent_users, MAX_CONCURRENT_USERS)
    config.duration_seconds = min(config.duration_seconds, MAX_DURATION_SECONDS)
    config.ramp_up_seconds = min(config.ramp_up_seconds, config.duration_seconds)

    if not config.url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="URL must start with http:// or https://")

    runner = LoadTestRunner()
    try:
        results = await runner.run_test(config)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Test execution failed: {exc}")

    if not results:
        raise HTTPException(status_code=422, detail="No results collected. Check that the URL is reachable.")

    metrics = calculate_metrics(results)
    report = generate_report(config, metrics, results)
    return report


@app.post("/test/quick")
async def run_quick_test(config: LoadTestConfig):
    """
    Run a quick 5-second, 10-user test against the target URL.
    Useful for a fast sanity check before a full load test.
    """
    config.concurrent_users = 10
    config.duration_seconds = 5
    config.ramp_up_seconds = 1

    if not config.url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="URL must start with http:// or https://")

    runner = LoadTestRunner()
    try:
        results = await runner.run_test(config)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Quick test failed: {exc}")

    if not results:
        raise HTTPException(status_code=422, detail="No results collected. Check that the URL is reachable.")

    metrics = calculate_metrics(results)
    report = generate_report(config, metrics, results)
    return report
