/** Live camera inputs that change every frame, kept outside React and free of three.js so any page can write them. */
export const rig = {
  t: 0, // homepage story position, in STOPS units
  spin: 0, tilt: 0, // hero drag and pointer drift, degrees
  shot: null, // pose supplied by showcase mode
  override: null, // pose supplied while capturing a still
};
/** Showcase playback position, read by the on-screen controls without re-rendering React. */
export const reel = { time: 0, length: 1, shot: 0, veil: 0 };
