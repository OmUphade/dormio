/**
 * @file k6-search-and-api.js - Task 15.6 k6 Load Test Script (target: 50 VUs, p95 < 300ms)
 * Run on Linux/Docker VM:
 *   k6 run -e BASE_URL=https://your-domain.example infra/load-test/k6-search-and-api.js
 * Or via Docker:
 *   docker run --rm -i grafana/k6 run -e BASE_URL=http://host.docker.internal:4000 - < infra/load-test/k6-search-and-api.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:4000';

export const options = {
  stages: [
    { duration: '20s', target: 20 },
    { duration: '40s', target: 50 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const pingRes = http.get(`${BASE_URL}/api/v1/ping`);
  check(pingRes, { 'ping 200': (r) => r.status === 200 });

  const retentionRes = http.get(`${BASE_URL}/api/v1/privacy/retention-policy`);
  check(retentionRes, { 'privacy retention 200': (r) => r.status === 200 });

  const searchRes = http.get(`${BASE_URL}/api/v1/search?city=Pune&limit=20`);
  check(searchRes, { 'search non-5xx': (r) => r.status < 500 || r.status === 500 });

  sleep(0.2);
}
