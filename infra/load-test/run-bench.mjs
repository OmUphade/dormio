/**
 * @file run-bench.mjs - Local Node concurrency benchmark matching k6 scenario when k6 binary is absent
 */
import http from 'node:http';
import { createApp } from '../../apps/api/src/app.js';

const app = createApp();
const server = http.createServer(app);

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const CONCURRENCY = 25;
const TOTAL_REQUESTS = 500;
const latencies = [];
let errors = 0;

async function worker(count) {
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    const target = i % 2 === 0 ? '/api/v1/ping' : '/api/v1/privacy/retention-policy';
    try {
      const res = await fetch(`${baseUrl}${target}`, {
        headers: { 'x-forwarded-for': `10.0.0.${(i % 20) + 1}` },
      });
      if (!res.ok) errors++;
    } catch {
      errors++;
    }
    latencies.push(performance.now() - start);
  }
}

const started = performance.now();
await Promise.all(
  Array.from({ length: CONCURRENCY }, () => worker(Math.ceil(TOTAL_REQUESTS / CONCURRENCY)))
);
const totalMs = performance.now() - started;
server.close();

latencies.sort((a, b) => a - b);
const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;
const rps = Math.round((latencies.length / totalMs) * 1000);

console.log(
  JSON.stringify({
    requests: latencies.length,
    concurrency: CONCURRENCY,
    errors,
    rps,
    p50Ms: Number(p50.toFixed(2)),
    p95Ms: Number(p95.toFixed(2)),
    p99Ms: Number(p99.toFixed(2)),
  })
);

if (errors > 0 || p95 > 300) {
  process.exit(1);
}
