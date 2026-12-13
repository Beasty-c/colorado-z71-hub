/** Standard part slots for the Part Mapper. */
export const SLOTS = [
  'hood',
  'fender_LF',
  'fender_RF',
  'wheel_liner_LF',
  'wheel_liner_RF',
  'bumper_front',
  'bumper_rear',
  'grille',
  'headlamp_L',
  'headlamp_R',
  'door_LF',
  'door_RF',
  'door_LR',
  'door_RR',
  'mirror_L',
  'mirror_R',
  'cab',
  'bedside_L',
  'bedside_R',
  'bed_floor',
  'tailgate',
  'wheel_FL',
  'wheel_FR',
  'wheel_RL',
  'wheel_RR',
  'glass',
  'badge',
  'trim',
  'lamps_rear',
  'chassis',
  'interior',
] as const;

export type Slot = (typeof SLOTS)[number];
export const UNASSIGNED = 'unassigned' as const;
export type SlotOrNone = Slot | typeof UNASSIGNED;

export function isSlot(s: string): s is Slot {
  return (SLOTS as readonly string[]).includes(s);
}

/** Left/right partner pairs used by the symmetry lock. L = driver (-X), R = passenger (+X). */
const PAIRS: [Slot, Slot][] = [
  ['fender_LF', 'fender_RF'],
  ['wheel_liner_LF', 'wheel_liner_RF'],
  ['headlamp_L', 'headlamp_R'],
  ['door_LF', 'door_RF'],
  ['door_LR', 'door_RR'],
  ['mirror_L', 'mirror_R'],
  ['bedside_L', 'bedside_R'],
  ['wheel_FL', 'wheel_FR'],
  ['wheel_RL', 'wheel_RR'],
];

export function mirrorSlot(s: Slot): Slot | null {
  for (const [a, b] of PAIRS) {
    if (a === s) return b;
    if (b === s) return a;
  }
  return null;
}

export function slotSide(s: Slot): -1 | 0 | 1 {
  if (/_(L|LF|LR)$/.test(s) || s === 'wheel_FL' || s === 'wheel_RL') return -1;
  if (/_(R|RF|RR)$/.test(s) || s === 'wheel_FR' || s === 'wheel_RR') return 1;
  return 0;
}

export const WHEEL_SLOTS: Slot[] = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'];

/** Slots that take body paint / wraps by default. */
export const PAINT_SLOTS: Slot[] = [
  'hood',
  'fender_LF',
  'fender_RF',
  'door_LF',
  'door_RF',
  'door_LR',
  'door_RR',
  'cab',
  'bedside_L',
  'bedside_R',
  'tailgate',
  'bumper_front',
  'bumper_rear',
  'mirror_L',
  'mirror_R',
];

/** Slots the "Trim & Beltline Blackout" toggle paints black. */
export const BLACKOUT_SLOTS: Slot[] = ['grille', 'badge', 'trim', 'mirror_L', 'mirror_R'];

/** Colour chips used to tint slots in the Part Mapper view. */
export function slotColor(s: SlotOrNone): string {
  if (s === UNASSIGNED) return '#3a3f4b';
  const i = SLOTS.indexOf(s);
  const hue = (i * 137.508) % 360;
  return `hsl(${hue.toFixed(0)}, 70%, 55%)`;
}

export function slotLabel(s: SlotOrNone): string {
  return s === UNASSIGNED ? 'unassigned' : s;
}
