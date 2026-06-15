"""
Percentile calculations and metrics aggregation.
"""
import math
from collections import defaultdict
from typing import Any

from .runner import RequestResult


def _percentile(sorted_values: list[float], p: float) -> float:
    if not sorted_values:
        return 0.0
    n = len(sorted_values)
    idx = (p / 100) * (n - 1)
    lower = int(math.floor(idx))
    upper = int(math.ceil(idx))
    if lower == upper:
        return sorted_values[lower]
    frac = idx - lower
    return sorted_values[lower] * (1 - frac) + sorted_values[upper] * frac


def calculate_metrics(results: list[RequestResult]) -> dict[str, Any]:
    if not results:
        return {}

    total = len(results)
    successful = [r for r in results if r.error is None and r.status_code is not None and r.status_code < 400]
    failed = [r for r in results if r.error is not None or (r.status_code is not None and r.status_code >= 400)]

    latencies = sorted(r.latency_ms for r in results)
    successful_count = len(successful)
    failed_count = len(failed)
    error_rate = (failed_count / total * 100) if total > 0 else 0.0

    # Duration for throughput
    if len(results) > 1:
        duration = max(r.timestamp for r in results) - min(r.timestamp for r in results)
        throughput_rps = total / duration if duration > 0 else 0.0
    else:
        throughput_rps = 0.0

    # Status code breakdown
    status_code_breakdown: dict[str, int] = defaultdict(int)
    for r in results:
        key = str(r.status_code) if r.status_code is not None else "None"
        status_code_breakdown[key] += 1

    # Error breakdown
    error_breakdown: dict[str, int] = defaultdict(int)
    for r in results:
        if r.error:
            error_type = r.error.split(":")[0].strip()
            error_breakdown[error_type] += 1

    # Latency over time (per-second breakdown)
    if results:
        min_ts = min(r.timestamp for r in results)
        per_second: dict[int, list[float]] = defaultdict(list)
        for r in results:
            second = int(r.timestamp - min_ts)
            per_second[second].append(r.latency_ms)

        latency_over_time = [
            {
                "second": s,
                "avg_latency": sum(lats) / len(lats),
                "rps": len(lats),
            }
            for s, lats in sorted(per_second.items())
        ]
    else:
        latency_over_time = []

    return {
        "total_requests": total,
        "successful_requests": successful_count,
        "failed_requests": failed_count,
        "error_rate": round(error_rate, 2),
        "throughput_rps": round(throughput_rps, 2),
        "latency_p50": round(_percentile(latencies, 50), 2),
        "latency_p75": round(_percentile(latencies, 75), 2),
        "latency_p90": round(_percentile(latencies, 90), 2),
        "latency_p95": round(_percentile(latencies, 95), 2),
        "latency_p99": round(_percentile(latencies, 99), 2),
        "latency_min": round(latencies[0], 2) if latencies else 0.0,
        "latency_max": round(latencies[-1], 2) if latencies else 0.0,
        "latency_mean": round(sum(latencies) / len(latencies), 2) if latencies else 0.0,
        "latency_over_time": latency_over_time,
        "status_code_breakdown": dict(status_code_breakdown),
        "error_breakdown": dict(error_breakdown),
    }
