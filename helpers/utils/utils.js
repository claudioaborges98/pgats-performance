export function sharedIterationsOptions(vus = 10, iterations = 100, name = 'shared_iter') {
  return {
    [name]: {
      executor: 'shared-iterations',
      vus,
      iterations
    }
  };
}

export function perVuIterationsOptions(vus = 10, iterations = 10, name = 'per_vu') {
  return {
    [name]: {
      executor: 'per-vu-iterations',
      vus,
      iterations
    }
  };
}

export function constantVUsOptions(vus = 10, duration = '30s', name = 'const_vu') {
  return {
    [name]: {
      executor: 'constant-vus',
      vus,
      duration
    }
  };
}

export function rampingVUsOptions(
  startVUs = 0,
  stages = [
    { duration: '10s', target: 10 },
    { duration: '10s', target: 20 },
    { duration: '10s', target: 0 }
  ],
  name = 'ramping_vu'
) {
  return {
    [name]: {
      executor: 'ramping-vus',
      startVUs,
      stages
    }
  };
}

export function constantArrivalRateOptions(
  duration = '30s',
  rate = 5,
  timeUnit = '1s',
  preAllocatedVUs = 10,
  maxVUs = 20,
  name = 'const_arrival_rate'
) {
  return {
    [name]: {
      executor: 'constant-arrival-rate',
      duration,
      rate,
      timeUnit,
      preAllocatedVUs,
      maxVUs
    }
  };
}

export function rampingArrivalRateOptions(
  startRate = 2,
  timeUnit = '1s',
  preAllocatedVUs = 10,
  stages = [
    { duration: '5s', target: 10 },
    { duration: '10s', target: 20 },
    { duration: '5s', target: 0 }
  ],
  name = 'ramping_arrival'
) {
  return {
    [name]: {
      executor: 'ramping-arrival-rate',
      startRate,
      timeUnit,
      preAllocatedVUs,
      stages
    }
  };
}
