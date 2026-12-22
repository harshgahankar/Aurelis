import { PAINTS, FINISHES } from './colors.js';
import { WHEELS, WHEEL_FINISHES, CALIPERS } from './wheels.js';
import { LEATHERS, STITCHINGS, SEATS, AMBIENTS, TRIMS } from './interiors.js';

// One row per single-choice option group. Order is the share-link format: append only.
export const GROUPS = [
  { key: 'paint', label: 'Exterior color', section: 'Exterior', options: PAINTS, initial: 'pearl' },
  { key: 'finish', label: 'Paint finish', section: 'Exterior', options: FINISHES, initial: 'gloss' },
  { key: 'wheels', label: 'Wheels', section: 'Wheels', options: WHEELS, initial: 'aero' },
  { key: 'wheelFinish', label: 'Wheel finish', section: 'Wheels', options: WHEEL_FINISHES, initial: 'silver' },
  { key: 'caliper', label: 'Brake calipers', section: 'Brakes', options: CALIPERS, initial: 'red' },
  { key: 'leather', label: 'Seat leather', section: 'Interior', options: LEATHERS, initial: 'onyx' },
  { key: 'stitching', label: 'Stitching', section: 'Interior', options: STITCHINGS, initial: 'matching' },
  { key: 'seats', label: 'Seat style', section: 'Interior', options: SEATS, initial: 'comfort' },
  { key: 'ambient', label: 'Ambient lighting', section: 'Interior', options: AMBIENTS, initial: 'warm' },
  { key: 'trim', label: 'Interior trim', section: 'Trim', options: TRIMS, initial: 'aluminium' },
];
