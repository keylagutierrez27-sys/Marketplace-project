import http from 'k6/http';
import { check, sleep } from 'k6';

const target = __ENV.UNIMARKET_LOAD_BASE_URL;
if (!target || __ENV.UNIMARKET_LOAD_APPROVED !== 'development-only') {
  throw new Error('Explicit development target and load authorization required');
}
if (!/^https?:\/\/[^\/@?#]+(\/[^?#]*)?$/.test(target) || /marketplace-project-production/i.test(target)) {
  throw new Error('Invalid or production target');
}

export const options = {
  stages: [50, 100, 250, 500, 1000, 1500, 2000]
    .flatMap((v) => [{ duration: '2m', target: v }, { duration: '3m', target: v }])
    .concat([{ duration: '2m', target: 0 }]),
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const response = http.get(`${target.replace(/\/$/, '')}/health`, {
    redirects: 0,
    tags: { operation: 'public_catalog' },
  });
  check(response, { 'catalog HTTP 200': (r) => r.status === 200 });
  sleep(1);
}
