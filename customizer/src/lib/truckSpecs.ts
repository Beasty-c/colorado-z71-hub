/**
 * GM reference numbers for the 2015 Colorado Z71 Crew Cab Short Box 4WD (1/T2M43).
 * Source: ../colorado_2015_z71_specs.json (GM upfitter manual pages cited there).
 * All values in millimetres unless noted.
 */
export const GM = {
  wheelbase: 3258.8,
  trackFront: 1586.0,
  trackRear: 1586.0,
  frontOverhang: 959.8,
  frontAxleToRearBumper: 4443.1,
  overallLength: 5402.9,
  bodyWidthMax: 1874.5,
  widthWithMirrors: 2110.8,
  frontAxleToBackOfCab: 2664.7,
  boxFrontToRearAxle: 586.4,
  boxTopLength: 1712.4,
  boxWidthZ71: 1872.4,
  frontWheelOpeningFwd: 473.0,
  frontWheelOpeningRwd: 421.4,
  hoodLeadingEdgeFwdOfAxle: 878.9,
  /** GM p48 HE: rear top of frame above ground, stock tire. Used as Z=0 for CAD exports. */
  topOfFrameAboveGround: 749.0,
  /** p46 front ground clearance, stock 255/65R17 */
  groundClearanceFront: 219.7,
  /** p48 dim G, rear axle ground clearance */
  groundClearanceRearAxle: 381.6,
  roofAboveTopOfFrame: 1491.5,
  /** order guide p.37-38 published dims */
  overallHeight: 1793,
  minGroundClearance: 213,
  approachAngleDeg: 17.4,
  departureAngleDeg: 22.1,
  stockWheel: { diameterIn: 17, widthIn: 8, offsetMm: 33, boltPattern: '6x120', hubBore: 66.9 },
  stockTire: '255/65R17',
} as const;

