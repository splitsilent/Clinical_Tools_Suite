export const cdcMilestonesRoot = 'https://www.cdc.gov/act-early/milestones/';

export const milestoneDomains = [
  ['Movement and physical development', 'dmMovement'],
  ['Cognitive development', 'dmCognitive'],
  ['Language and communication', 'dmLanguage'],
  ['Social and emotional development', 'dmSocial'],
];

// Selected examples paraphrased from the named CDC checklists, in milestoneDomains order.
export const milestones = [
  {
    months: 2, slug: '2-months',
    examples: [
      ['Lifts the head while lying on the stomach', 'Briefly uncurls the hands'],
      ['Watches a moving caregiver', 'Looks at a toy for a few seconds'],
      ['Vocalizes in ways other than crying', 'Responds to a loud noise'],
      ['Settles when held or spoken to', 'Returns a caregiver’s smile'],
    ],
  },
  {
    months: 4, slug: '4-months',
    examples: [
      ['Keeps the head steady when held upright', 'Holds a toy placed in the hand', 'Raises the chest on forearms while prone'],
      ['Watches their own hands'],
      ['Coos and sometimes vocalizes back', 'Turns toward a caregiver’s voice'],
      ['Smiles to draw attention', 'Chuckles in response to play'],
    ],
  },
  {
    months: 6, slug: '6-months',
    examples: [
      ['Rolls from stomach to back', 'Props with the hands when sitting'],
      ['Explores objects with the mouth', 'Reaches for a wanted toy'],
      ['Takes turns vocalizing', 'Makes squealing sounds'],
      ['Recognizes familiar people', 'Enjoys looking in a mirror'],
    ],
  },
  {
    months: 9, slug: '9-months',
    examples: [
      ['Gets into sitting independently', 'Transfers an object between hands', 'Rakes food with the fingers'],
      ['Looks for a dropped object that is out of sight', 'Bangs two objects together'],
      ['Babbles repeated syllables', 'Raises arms to ask to be picked up'],
      ['Responds to their name', 'Smiles or laughs during peek-a-boo'],
    ],
  },
  {
    months: 12, slug: '1-year',
    examples: [
      ['Pulls to standing', 'Walks while holding furniture', 'Picks up small pieces with thumb and index finger'],
      ['Drops an item into a container', 'Searches for an object they saw you hide'],
      ['Waves goodbye', 'Uses a special name for a parent'],
      ['Plays a simple back-and-forth game with a caregiver'],
    ],
  },
  {
    months: 15, slug: '15-months',
    examples: [
      ['Takes a few independent steps', 'Finger-feeds some food'],
      ['Stacks at least two small objects', 'Tries to use familiar objects appropriately'],
      ['Attempts one or two words beyond names for parents', 'Points to request something'],
      ['Imitates another child’s play', 'Shows a caregiver a favorite object'],
    ],
  },
  {
    months: 18, slug: '18-months',
    examples: [
      ['Walks independently', 'Scribbles', 'Attempts to use a spoon'],
      ['Imitates a household task', 'Plays with a toy in a simple functional way'],
      ['Attempts at least three words beyond names for parents', 'Follows a one-step direction without a gesture'],
      ['Points to share interest', 'Helps by offering an arm or foot during dressing'],
    ],
  },
  {
    months: 24, slug: '2-years',
    examples: [
      ['Runs', 'Kicks a ball', 'Uses a spoon to eat'],
      ['Stabilizes an object with one hand while the other hand works', 'Tries buttons and switches on a toy'],
      ['Combines at least two words', 'Points to at least two named body parts'],
      ['Notices when another person is upset', 'Looks to a caregiver for cues in a new situation'],
    ],
  },
  {
    months: 30, slug: '30-months',
    examples: [
      ['Jumps with both feet leaving the floor', 'Twists lids or knobs', 'Turns book pages singly'],
      ['Uses objects in pretend play', 'Follows a two-step direction'],
      ['Uses about 50 words', 'Combines words including an action word'],
      ['Plays beside and sometimes with other children', 'Follows simple routines with a prompt'],
    ],
  },
  {
    months: 36, slug: '3-years',
    examples: [
      ['Strings large items onto a cord', 'Uses a fork', 'Puts on some clothing independently'],
      ['Draws a circle when shown how', 'Avoids a hot object after a warning'],
      ['Exchanges at least two turns in conversation', 'Asks simple questions'],
      ['Notices peers and joins their play'],
    ],
  },
  {
    months: 48, slug: '4-years',
    examples: [
      ['Usually catches a large ball', 'Unfastens some buttons', 'Uses fingers and thumb to hold a pencil or crayon'],
      ['Names a few colors', 'Draws a person with at least three body parts'],
      ['Uses sentences of at least four words', 'Describes an event from the day'],
      ['Takes on a role during pretend play', 'Comforts someone who is upset'],
    ],
  },
  {
    months: 60, slug: '5-years',
    examples: [
      ['Fastens some buttons', 'Hops on one foot'],
      ['Counts to ten', 'Attends to a nonscreen activity for five to ten minutes', 'Writes some letters from their name'],
      ['Tells a story with at least two events', 'Recognizes or uses simple rhymes'],
      ['Takes turns in games', 'Helps with simple chores'],
    ],
  },
];

const aap = 'AAP HealthyChildren, Newborn Reflexes';
const futagi = 'Futagi et al. (2012)';
const ontario = 'Critical Care Services Ontario (2017), Table 2';
const wang = 'Wang et al. (2025), literature summary';

export const reflexSources = [
  [aap, 'https://www.healthychildren.org/English/ages-stages/baby/Pages/Newborn-Reflexes.aspx'],
  [futagi, 'https://doi.org/10.1155/2012/191562'],
  [ontario, 'https://criticalcareontario.ca/wp-content/uploads/2020/10/Guidelines-for-Basic-Paediatric-Neurological-Observation-Revised-Feb-2017.pdf#page=13'],
  [wang, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11794803/'],
];

// Ages are postnatal months. An open-ended window has no reported upper age.
export const reflexes = [
  { name: 'Moro', emergence: [0, 0], end: 6, source: futagi },
  { name: 'Rooting', emergence: [0, 0], end: 4, source: aap },
  { name: 'Palmar grasp', emergence: [0, 0], end: 6, source: futagi },
  { name: 'Plantar grasp', emergence: [0, 0], end: 12, source: futagi },
  { name: 'Asymmetric tonic neck (ATNR)', emergence: [2, 2], end: 6, source: ontario },
  { name: 'Symmetric tonic neck (STNR)', emergence: [6, 9], integration: [9, 11], end: 11, source: wang },
  { name: 'Tonic labyrinthine (forward)', emergence: [3, 3], integration: [3, 4], end: 4, source: wang },
  { name: 'Tonic labyrinthine (backward)', emergence: [0, 0], integration: [1.5, 36], end: 36, source: wang },
  { name: 'Babinski response', emergence: [0, 0], end: 24, source: ontario },
  { name: 'Stepping', emergence: [0, 0], end: 2, source: aap },
  { name: 'Landau', emergence: [3, 3], end: 24, source: ontario },
  { name: 'Parachute', emergence: [7, 7], end: null, source: ontario },
];

export function checklistForAge(ageMonths) {
  if (!Number.isFinite(ageMonths) || ageMonths < 0 || ageMonths >= 72) return null;
  return milestones.findLast(({ months }) => months <= ageMonths) ?? milestones[0];
}

export function reflexTiming(ageMonths, reflex) {
  const [start, emergingThrough] = reflex.emergence;
  if (ageMonths < start) return 'Before reported emergence';
  if (ageMonths < emergingThrough) return 'Reported emergence window';
  if (reflex.end !== null && ageMonths > reflex.end) return 'After reported age window';
  if (reflex.integration && ageMonths >= reflex.integration[0]) return 'Reported integration window';
  return 'Within reported age window';
}
