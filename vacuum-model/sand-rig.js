// Shared by the standalone scene and its physics worker. The mouth is measured
// at the inner edge of the GLB funnel, in the model's original coordinates.
const sandVacuumRig = Object.freeze({
  scale: 0.50,
  halfWidth: 0.48,
  halfLength: 0.66,
  wheelRadius: 0.221,
  wheelTrackHalf: 0.355,
  mouthOffset: 0.495,
  mouthHeight: 0.27,
  mouthPitch: Math.PI / 3,
  reachMin: 1.12,
  reachMax: 2.15,
});
