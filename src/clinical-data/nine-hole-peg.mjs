export const pegSources = {
  pediatric: {
    author: 'Poole et al. (2005)',
    population: '406 children ages 4–19',
    protocol: 'Place all nine pegs and then remove them. Timed in seconds for each hand.',
    url: 'https://doi.org/10.1197/j.jht.2005.04.003',
    table: 'Table 2',
    sides: ['Dominant hand', 'Nondominant hand'],
    verification: 'Checked against the original published table',
  },
  adult: {
    author: 'Grice et al. (2003)',
    population: '703 healthy adults ages 21 and older',
    protocol: 'Commercial Nine-Hole Peg Test board. Time to place and remove nine pegs.',
    url: 'https://doi.org/10.5014/ajot.57.5.570',
    table: 'Tables 1–2',
    sides: ['Right hand', 'Left hand'],
    verification: 'Checked against the original published table',
  },
};

// [first hand mean, first hand SD, second hand mean, second hand SD], in seconds.
// Hand order is cohort-specific and defined in pegSources above.
export const pegTables = {
  pediatric: {
    male: {
      '4-5': [29.8, 3.8, 34.5, 5.9],
      '6-7': [25.5, 6.0, 28.5, 6.6],
      '8-9': [19.9, 3.9, 21.7, 4.3],
      '10-11': [18.9, 4.1, 20.2, 3.3],
      '12-13': [18.0, 2.5, 18.4, 2.6],
      '14-15': [18.0, 2.7, 18.6, 1.8],
      '16-17': [16.9, 2.0, 17.1, 2.4],
      '18-19': [16.1, 1.6, 16.7, 1.2],
    },
    female: {
      '4-5': [30.2, 6.3, 33.2, 6.2],
      '6-7': [22.5, 2.3, 25.9, 5.2],
      '8-9': [18.7, 1.9, 21.2, 3.2],
      '10-11': [16.7, 3.4, 19.0, 3.1],
      '12-13': [17.1, 1.8, 18.1, 2.2],
      '14-15': [16.8, 2.4, 18.1, 1.8],
      '16-17': [15.8, 1.9, 17.1, 1.8],
      '18-19': [16.1, 2.1, 17.4, 2.0],
    },
  },
  adult: {
    male: {
      '21-25': [16.41, 1.65, 17.53, 1.73],
      '26-30': [16.88, 1.89, 17.84, 2.22],
      '31-35': [17.54, 2.70, 18.47, 2.94],
      '36-40': [17.71, 2.12, 18.62, 2.30],
      '41-45': [18.54, 2.88, 18.49, 2.42],
      '46-50': [18.35, 2.47, 19.57, 2.69],
      '51-55': [18.93, 2.37, 19.84, 3.10],
      '56-60': [20.90, 4.55, 21.64, 3.39],
      '61-65': [20.87, 3.50, 21.60, 2.98],
      '66-70': [21.23, 3.29, 22.29, 3.71],
      '71+': [25.79, 5.60, 25.95, 4.54],
    },
    female: {
      '21-25': [16.04, 1.82, 17.21, 1.55],
      '26-30': [15.90, 1.91, 16.97, 1.77],
      '31-35': [16.69, 1.70, 17.47, 2.13],
      '36-40': [16.74, 1.95, 18.16, 2.08],
      '41-45': [16.54, 2.14, 17.64, 2.06],
      '46-50': [17.36, 2.01, 17.96, 2.30],
      '51-55': [17.38, 1.88, 18.92, 2.29],
      '56-60': [17.86, 2.39, 19.48, 3.26],
      '61-65': [18.99, 2.18, 20.33, 2.76],
      '66-70': [19.90, 3.15, 21.44, 3.97],
      '71+': [22.49, 6.02, 24.11, 5.66],
    },
  },
};
