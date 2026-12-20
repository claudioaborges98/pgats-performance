import http from 'k6/http';
import { sleep, check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export const options = {
  vus: 10,
  duration: '30s',
  cloud: {
    projectID: 8517500,
    distribution: {
      ashburn: { loadZone: 'amazon:us:ashburn', percent: 100 },
    },
  },
  thresholds: {
    'http_req_failed': ['rate<0.05'],
    'checks': ['rate>0.95']
  }
};

export default function() {
  let res = http.get(BASE_URL);
  check(res, { "status is 200": (res) => res.status === 200 });
  sleep(1);
}
