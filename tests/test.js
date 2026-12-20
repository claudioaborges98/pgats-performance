import http from 'k6/http';
import { sleep, check } from 'k6';
import exec from 'k6/execution';
import { SharedArray } from 'k6/data';
import { Trend, Counter, Rate, Gauge } from 'k6/metrics';
import realizarLogin from '../helpers/requests/login.js';
import cadastrarPet from '../helpers/requests/postPets.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

const postPetsDuration = new Trend('post_pets_duration');
const postPetsCounter = new Counter('post_pets_counter');
const postPetsRate = new Rate('post_pets_rate');
const postPetsGauge = new Gauge('post_pets_gauge');

const getUsersDuration = new Trend('get_users_duration');
const getUsersCounter = new Counter('get_users_counter');
const getUsersRate = new Rate('get_users_rate');
const getUsersGauge = new Gauge('get_users_gauge');

const pets = new SharedArray('pets', () => JSON.parse(open('../fixtures/massaDeDados.json')));

export const options = {
  stages: [
    { duration: '5s', target: 2 },
    { duration: '10s', target: 5 },
    { duration: '5s', target: 0 }
  ],
  thresholds: {
    'http_req_failed': ['rate<0.05'],
    'checks': ['rate>0.95'],
    'post_pets_rate': ['rate>0.95'],
    'get_users_rate': ['rate>0.95'],
    'post_pets_duration': ['p(95)<1000'],
    'get_users_duration': ['p(95)<1000']
  }
};

export function setup() {
  const username = __ENV.LOGIN_USERNAME || 'tiago';
  const password = __ENV.LOGIN_PASSWORD || '123456';
  const resLogin = realizarLogin(username, password);

  check(resLogin, {
    'setup: login deve retornar status 200': (res) => res.status === 200
  });

  if (resLogin.status !== 200) {
    throw new Error(`Falha no login durante setup. Status: ${resLogin.status}`);
  }

  return { token: resLogin.json('token') };
}

export default function (data) {
  const pet = pets[Math.floor(Math.random() * pets.length)];
  const petName = `${pet.name}_${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}`;
  const petType = pet.type;

  let resPets = cadastrarPet(petName, petType, data.token);
  check(resPets, { "POST Pets: O status code deve ser 201": (res) => res.status === 201 });
  sleep(0.5)
  postPetsDuration.add(resPets.timings.duration);
  postPetsCounter.add(1);
  postPetsRate.add(resPets.status === 201);
  postPetsGauge.add(resPets.body.length);

  let resUsers = http.get(
    `${BASE_URL}/users`,
    {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${data.token}`
      }
    }
  );
  check(resUsers, { "GET Users: O status code deve ser 200": (res) => res.status === 200 });
  sleep(0.5);
  getUsersDuration.add(resUsers.timings.duration);
  getUsersCounter.add(1);
  getUsersRate.add(resUsers.status === 200);
  getUsersGauge.add(resUsers.body.length);
}