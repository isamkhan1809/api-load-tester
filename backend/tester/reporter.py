"""
Report generation from metrics and raw results.
"""
import math
from typing import Any

from .runner import LoadTestConfig, RequestResult


def _performance_grade(p95: float, error_rate: float) -> str:
    """
    Grade based on P95 latency and error rate.
    A: p95 < 200ms and error_rate < 1%
    B: p95 < 500ms and error_rate < 5%
    C: p95 < 1000ms and error_rate < 10%
    D: p95 < 2000ms and error_rate < 20%
    F: anything worse
    """
    if error_rate >= 20 or p95 >= 2000:
        return "F"
    if error_rate >= 10 or p95 >= 1000:
        return "D"
    if error_rate >= 5 or p95 >= 500:
        return "C"
    if error_rate >= 1 or p95 >= 200:
        return "B"
    return "A"


def _recommendations(metrics: dict[str, Any], config: LoadTestConfig) -> list[str]:
    recs = []
    p95 = metrics.get("latency_p95", 0)
    p99 = metrics.get("latency_p99", 0)
    error_rate = metrics.get("error_rate", 0)
    throughput = metrics.get("throughput_rps", 0)
    error_breakdown = metrics.get("error_breakdown", {})

    if error_rate > 5:
        recs.append(
            f"High error rate ({error_rate}%). Investigate server-side errors or rate limiting."
        )
    if "Timeout" in error_breakdown:
        recs.append(
            "Timeout errors detected. Consider increasing server timeout or reducing concurrent users."
        )
    if "ConnectionError" in error_breakdown:
        recs.append(
            "Connection errors detected. The target may be refusing connections — check firewall rules or connection limits."
        )
    if p95 > 1000:
        recs.append(
            f"P95 latency is {p95}ms (> 1s). Consider adding caching, connection pooling, or horizontal scaling."
        )
    elif p95 > 500:
        recs.append(
            f"P95 latency is {p95}ms. Profile slow endpoints and review database query performance."
        )
    if p99 > p95 * 3 and p99 > 500:
        recs.append(
            f"Large gap between P95 ({p95}ms) and P99 ({p99}ms) suggests occasional slow outliers. "
            "Check for GC pauses or resource contention."
        )
    if throughput < 10 and config.concurrent_users >= 10:
        recs.append(
            f"Low throughput ({throughput} RPS) under {config.concurrent_users} concurrent users. "
            "The server may be CPU or I/O bound."
        )
    if config.concurrent_users == config.concurrent_users and error_rate < 1 and p95 < 200:
        recs.append(
            "Performance looks healthy! Consider increasing concurrent users or duration for a more aggressive test."
        )
    if not recs:
        recs.append("No critical issues detected. Monitor production traffic for anomalies.")
    return recs


def _latency_histogram(results: list[RequestResult]) -> list[dict[str, Any]]:
    buckets = [
        (0, 50, "0-50ms"),
        (50, 100, "50-100ms"),
        (100, 200, "100-200ms"),
        (200, 500, "200-500ms"),
        (500, 1000, "500ms-1s"),
        (1000, 2000, "1s-2s"),
        (2000, float("inf"), ">2s"),
    ]
    histogram = []
    for lo, hi, label in buckets:
        count = sum(1 for r in results if lo <= r.latency_ms < hi)
        histogram.append({"bucket": label, "count": count})
    return histogram


def generate_report(
    config: LoadTestConfig,
    metrics: dict[str, Any],
    results: list[RequestResult],
) -> dict[str, Any]:
    grade = _performance_grade(
        p95=metrics.get("latency_p95", 0),
        error_rate=metrics.get("error_rate", 0),
    )

    return {
        "test_config": {
            "url": config.url,
            "method": config.method,
            "concurrent_users": config.concurrent_users,
            "duration_seconds": config.duration_seconds,
            "ramp_up_seconds": config.ramp_up_seconds,
            "has_headers": bool(config.headers),
            "has_body": bool(config.body),
        },
        "summary": {
            "total_requests": metrics.get("total_requests", 0),
            "successful_requests": metrics.get("successful_requests", 0),
            "failed_requests": metrics.get("failed_requests", 0),
            "error_rate": metrics.get("error_rate", 0),
            "throughput_rps": metrics.get("throughput_rps", 0),
            "latency_mean": metrics.get("latency_mean", 0),
            "latency_min": metrics.get("latency_min", 0),
            "latency_max": metrics.get("latency_max", 0),
            "latency_p50": metrics.get("latency_p50", 0),
            "latency_p75": metrics.get("latency_p75", 0),
            "latency_p90": metrics.get("latency_p90", 0),
            "latency_p95": metrics.get("latency_p95", 0),
            "latency_p99": metrics.get("latency_p99", 0),
        },
        "performance_grade": grade,
        "recommendations": _recommendations(metrics, config),
        "latency_histogram": _latency_histogram(results),
        "timeline": metrics.get("latency_over_time", []),
        "status_code_breakdown": metrics.get("status_code_breakdown", {}),
        "error_breakdown": metrics.get("error_breakdown", {}),
        "raw_results": [
            {
                "status_code": r.status_code,
                "latency_ms": round(r.latency_ms, 2),
                "error": r.error,
                "timestamp": r.timestamp,
            }
            for r in results[-100:]
        ],
    }
