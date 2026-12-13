/**
 * Seam-coupling rules: when a panel is deformed, these neighbours receive the
 * same spatial displacement field so shared edges move together and panel gaps
 * stay closed. Fields are smooth functions of position, so two coincident
 * edge vertices on adjacent panels get identical displacement.
 */
import type { Slot } from '../scene/slots';

export const COUPLING: Partial<Record<Slot, Slot[]>> = {
  fender_LF: ['bumper_front', 'hood', 'wheel_liner_LF', 'door_LF', 'headlamp_L', 'grille', 'cab'],
  fender_RF: ['bumper_front', 'hood', 'wheel_liner_RF', 'door_RF', 'headlamp_R', 'grille', 'cab'],
  hood: ['fender_LF', 'fender_RF', 'grille', 'headlamp_L', 'headlamp_R'],
  bumper_front: ['fender_LF', 'fender_RF', 'grille', 'wheel_liner_LF', 'wheel_liner_RF'],
  grille: ['hood', 'bumper_front', 'headlamp_L', 'headlamp_R'],
  headlamp_L: ['grille', 'fender_LF', 'hood'],
  headlamp_R: ['grille', 'fender_RF', 'hood'],
  door_LF: ['fender_LF', 'door_LR'],
  door_RF: ['fender_RF', 'door_RR'],
  door_LR: ['door_LF', 'bedside_L'],
  door_RR: ['door_RF', 'bedside_R'],
  bedside_L: ['tailgate', 'bumper_rear', 'door_LR', 'cab', 'bed_floor'],
  bedside_R: ['tailgate', 'bumper_rear', 'door_RR', 'cab', 'bed_floor'],
  tailgate: ['bedside_L', 'bedside_R', 'bumper_rear'],
  bumper_rear: ['bedside_L', 'bedside_R', 'tailgate'],
  wheel_liner_LF: ['fender_LF'],
  wheel_liner_RF: ['fender_RF'],
};

export function coupledWith(s: Slot): Slot[] {
  return COUPLING[s] ?? [];
}
