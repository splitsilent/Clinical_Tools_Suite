const cervical = {
  study: 'Apti (2023), Table 2',
  population: '300 healthy adults ages 18–29',
  protocol: 'Seated active cervical ROM with a digital goniometer.',
  url: 'https://doi.org/10.4274/jtss.galenos.2023.33042',
};
const shoulder = {
  study: 'Gill et al. (2020)',
  population: '2,404 community participants ages 20–91',
  protocol: 'Active shoulder ROM, stratified by sex and side.',
  url: 'https://doi.org/10.1186/s12891-020-03665-9',
};
const elbow = {
  study: 'Soucie et al. (2011), CDC Joint Range of Motion Study, ages 20–44 table',
  population: 'Reference group without conditions affecting joint mobility',
  protocol: 'Passive ROM measured by goniometer.',
  url: 'https://doi.org/10.1111/j.1365-2516.2010.02399.x',
};
const thumb = {
  study: 'Barakat, Field & Taylor (2013), Results',
  population: 'Healthy volunteers ages 18–37',
  protocol: 'Active thumb ROM. Match the study position and measurement method.',
  url: 'https://doi.org/10.1007/s11552-013-9492-y',
};

export const extensionSource = 'CDC Joint Range of Motion Study, measurement protocol p. 2. https://stacks.cdc.gov/view/cdc/153156';

export const romReferences = {
  cerv_flex: { source: cervical, values: 'Mean 57.7° (SD 8.2°)' },
  cerv_ext: { source: cervical, values: 'Mean 59.1° (SD 10.2°)' },
  cerv_latflex: { source: cervical, values: 'Right 42.1° (SD 7.9°). Left 41.4° (SD 7.7°).' },
  cerv_rot: { source: cervical, values: 'Right 71.1° (SD 10.5°). Left 70.2° (SD 9.7°).' },
  sh_flex: { source: { ...shoulder, study: shoulder.study + ', Table 1' }, values: 'Mean right/left: male 161.5°/159.9°, female 158.5°/157.1°.' },
  sh_abd: { source: { ...shoulder, study: shoulder.study + ', Table 2' }, values: 'Mean right/left: male 151.5°/149.7°, female 149.7°/147.7°.' },
  el_flex: { source: elbow, values: 'Mean female 150.0°, male 144.6°.' },
  fa_pron: { source: elbow, values: 'Mean female 82.0°, male 76.9°.' },
  fa_sup: { source: elbow, values: 'Mean female 90.6°, male 85.0°.' },
  th_ip_flex: { source: thumb, values: 'Mean 88° (observed 80–90°).' },
  th_ip_ext: { source: thumb, values: 'Mean 12° (observed 0–45°).' },
  th_mcp_flex: { source: thumb, values: 'Mean 60° (observed 43–70°).' },
  th_mcp_ext: { source: thumb, values: 'Mean 8.1° (observed 0–15°).' },
  th_cmc_palmar_abd: { source: thumb, values: 'Anteposition mean 61.2° (observed 50–71°).' },
  th_cmc_radial_abd: { source: thumb, values: 'Mean 62.9° (observed 53–71°).' },
};
