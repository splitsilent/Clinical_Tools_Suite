export const quickDashSource = 'Institute for Work & Health and the Upper Extremity Collaborative Group';
export const quickDashScoringURL = 'https://dash.iwh.on.ca/scoring-instructions';

export const quickDashSections = [
  { key: 'Core', prefix: 'qdcore', summary: 'QuickDASH', itemCount: 11, minimum: 10 },
  { key: 'Work', prefix: 'qdwork', summary: 'Work module', itemCount: 4, minimum: 4 },
  { key: 'Sport', prefix: 'qdsport', summary: 'Sport/performing arts module', itemCount: 4, minimum: 4 },
];

export function scoreQuickDash(answers, { itemCount, minimum }) {
  const responses = answers.filter(value => value !== null);
  const answered = responses.length;
  const valid = answers.length === itemCount
    && responses.every(value => Number.isInteger(value) && value >= 1 && value <= 5);
  return {
    answered,
    score: valid && answered >= minimum
      ? (responses.reduce((total, value) => total + value, 0) / answered - 1) * 25
      : null,
  };
}
