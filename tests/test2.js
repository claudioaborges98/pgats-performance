import http from 'k6/http';
import { sleep, check } from 'k6';
import {
  sharedIterationsOptions,
  perVuIterationsOptions,
  constantVUsOptions,
  rampingVUsOptions,
  constantArrivalRateOptions,
  rampingArrivalRateOptions
} from '../helpers/utils/utils.js';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export const options = {
  thresholds: {
    'http_req_failed': ['rate<0.05'],
    'checks': ['rate>0.95']
  },
  scenarios: {
    ...sharedIterationsOptions(10, 100),
    ...perVuIterationsOptions(10, 10),
    ...constantVUsOptions(10, '30s'),
    ...rampingVUsOptions(0, [
      { duration: '10s', target: 10 },
      { duration: '10s', target: 20 },
      { duration: '10s', target: 0 }
    ]),
    ...constantArrivalRateOptions('30s', 5, '1s', 10, 20),
    ...rampingArrivalRateOptions(2, '1s', 10, [
      { duration: '5s', target: 10 },
      { duration: '10s', target: 20 },
      { duration: '5s', target: 0 }
    ])
  }
};

export default function() {
  let res = http.get(BASE_URL);
  check(res, { "status is 200": (res) => res.status === 200 });
  sleep(1);
}
