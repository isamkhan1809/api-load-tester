"""
Async load test runner using httpx and asyncio.
"""
import asyncio
import time
from dataclasses import dataclass, field
from typing import Optional

import httpx
from pydantic import BaseModel


class LoadTestConfig(BaseModel):
    url: str
    method: str = "GET"
    headers: dict[str, str] = {}
    body: Optional[str] = None
    concurrent_users: int = 10
    duration_seconds: int = 30
    ramp_up_seconds: int = 5


@dataclass
class RequestResult:
    status_code: Optional[int]
    latency_ms: float
    error: Optional[str]
    timestamp: float


class LoadTestRunner:
    async def run_test(self, config: LoadTestConfig) -> list[RequestResult]:
        results: list[RequestResult] = []
        semaphore = asyncio.Semaphore(config.concurrent_users)
        start_time = time.monotonic()
        end_time = start_time + config.duration_seconds
        tasks = []

        async def virtual_user(user_index: int):
            # Ramp-up delay: spread users evenly over ramp_up_seconds
            if config.ramp_up_seconds > 0 and config.concurrent_users > 1:
                delay = (user_index / (config.concurrent_users - 1)) * config.ramp_up_seconds
            else:
                delay = 0
            await asyncio.sleep(delay)

            async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
                while time.monotonic() < end_time:
                    async with semaphore:
                        result = await self._single_request(client, config)
                        results.append(result)

        for i in range(config.concurrent_users):
            tasks.append(asyncio.create_task(virtual_user(i)))

        await asyncio.gather(*tasks, return_exceptions=True)
        return results

    async def _single_request(
        self, client: httpx.AsyncClient, config: LoadTestConfig
    ) -> RequestResult:
        timestamp = time.time()
        t0 = time.monotonic()
        try:
            content: Optional[bytes] = None
            if config.body:
                content = config.body.encode("utf-8")

            response = await client.request(
                method=config.method.upper(),
                url=config.url,
                headers=config.headers,
                content=content,
            )
            latency_ms = (time.monotonic() - t0) * 1000
            return RequestResult(
                status_code=response.status_code,
                latency_ms=latency_ms,
                error=None,
                timestamp=timestamp,
            )
        except httpx.TimeoutException as exc:
            latency_ms = (time.monotonic() - t0) * 1000
            return RequestResult(
                status_code=None,
                latency_ms=latency_ms,
                error=f"Timeout: {exc}",
                timestamp=timestamp,
            )
        except httpx.ConnectError as exc:
            latency_ms = (time.monotonic() - t0) * 1000
            return RequestResult(
                status_code=None,
                latency_ms=latency_ms,
                error=f"ConnectionError: {exc}",
                timestamp=timestamp,
            )
        except Exception as exc:
            latency_ms = (time.monotonic() - t0) * 1000
            return RequestResult(
                status_code=None,
                latency_ms=latency_ms,
                error=f"{type(exc).__name__}: {exc}",
                timestamp=timestamp,
            )
