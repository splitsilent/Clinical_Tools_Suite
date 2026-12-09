// Mean and SD in blocks per minute. Adult values are from the original Tables 3 and 4.
export const BBT_ADULT = {
  male: {
    "20-24": {R:{mean:88.2,sd:8.8}, L:{mean:86.4,sd:8.5}},
    "25-29": {R:{mean:85.0,sd:7.5}, L:{mean:84.1,sd:7.1}},
    "30-34": {R:{mean:81.9,sd:9.0}, L:{mean:81.3,sd:8.1}},
    "35-39": {R:{mean:81.9,sd:9.5}, L:{mean:79.8,sd:9.7}},
    "40-44": {R:{mean:83.0,sd:8.1}, L:{mean:80.0,sd:8.8}},
    "45-49": {R:{mean:76.9,sd:9.2}, L:{mean:75.8,sd:7.8}},
    "50-54": {R:{mean:79.0,sd:9.7}, L:{mean:77.0,sd:9.2}},
    "55-59": {R:{mean:75.2,sd:11.9}, L:{mean:73.8,sd:10.5}},
    "60-64": {R:{mean:71.3,sd:8.8}, L:{mean:70.5,sd:8.1}},
    "65-69": {R:{mean:68.4,sd:7.1}, L:{mean:67.4,sd:7.8}},
    "70-74": {R:{mean:66.3,sd:9.2}, L:{mean:64.3,sd:9.8}},
    "75+":   {R:{mean:63.0,sd:7.1}, L:{mean:61.3,sd:8.4}}
  },
  female: {
    "20-24": {R:{mean:88.0,sd:8.3}, L:{mean:83.4,sd:7.9}},
    "25-29": {R:{mean:86.0,sd:7.4}, L:{mean:80.9,sd:6.4}},
    "30-34": {R:{mean:85.2,sd:7.4}, L:{mean:80.2,sd:5.6}},
    "35-39": {R:{mean:84.8,sd:6.1}, L:{mean:83.5,sd:6.1}},
    "40-44": {R:{mean:81.1,sd:8.2}, L:{mean:79.7,sd:8.8}},
    "45-49": {R:{mean:82.1,sd:7.5}, L:{mean:78.3,sd:7.6}},
    "50-54": {R:{mean:77.7,sd:10.7}, L:{mean:74.3,sd:9.9}},
    "55-59": {R:{mean:74.7,sd:8.9}, L:{mean:73.6,sd:7.8}},
    "60-64": {R:{mean:76.1,sd:6.9}, L:{mean:73.6,sd:6.4}},
    "65-69": {R:{mean:72.0,sd:6.2}, L:{mean:71.3,sd:7.7}},
    "70-74": {R:{mean:68.6,sd:7.0}, L:{mean:68.3,sd:7.0}},
    "75+":   {R:{mean:65.0,sd:7.1}, L:{mean:63.6,sd:7.4}}
  }
};

export const BBT_CHILD = {
  male: {
    "6-7":  {R:{mean:54.4,sd:6.6}, L:{mean:50.7,sd:6.3}},
    "8-9":  {R:{mean:63.4,sd:4.3}, L:{mean:60.1,sd:4.9}},
    "10-11":{R:{mean:68.4,sd:6.9}, L:{mean:65.9,sd:6.8}},
    "12-13":{R:{mean:74.6,sd:8.3}, L:{mean:72.4,sd:8.2}},
    "14-15":{R:{mean:76.6,sd:8.7}, L:{mean:74.6,sd:7.9}},
    "16-17":{R:{mean:80.3,sd:8.7}, L:{mean:77.6,sd:5.1}},
    "18-19":{R:{mean:79.9,sd:8.9}, L:{mean:79.2,sd:8.8}}
  },
  female: {
    "6-7":  {R:{mean:57.9,sd:5.3}, L:{mean:54.2,sd:5.6}},
    "8-9":  {R:{mean:62.8,sd:5.1}, L:{mean:60.4,sd:5.2}},
    "10-11":{R:{mean:70.0,sd:7.6}, L:{mean:67.6,sd:8.6}},
    "12-13":{R:{mean:73.6,sd:8.1}, L:{mean:70.5,sd:6.2}},
    "14-15":{R:{mean:75.4,sd:8.5}, L:{mean:72.1,sd:7.6}},
    "16-17":{R:{mean:77.0,sd:9.0}, L:{mean:74.3,sd:9.1}},
    "18-19":{R:{mean:77.9,sd:9.4}, L:{mean:76.0,sd:8.5}}
  }
};

export const bbtSources = {
  adult: {
    author: 'Mathiowetz et al. (1985), adult norms',
    url: 'https://doi.org/10.5014/ajot.39.6.386',
    population: '628 adults ages 20–94 from the Milwaukee area',
    table: 'Original Tables 3–4',
  },
  pediatric: {
    author: 'Mathiowetz, Federman & Wiemer (1985)',
    url: 'https://doi.org/10.1177/000841748505200505',
    population: '471 participants ages 6–19',
    table: 'Pediatric table as reproduced by Shirley Ryan AbilityLab',
  },
};
