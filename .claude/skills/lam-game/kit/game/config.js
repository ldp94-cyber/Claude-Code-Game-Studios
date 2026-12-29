// PROTOTYPE - NOT FOR PRODUCTION
// Question: @QUESTION@
// Date: @DATE@
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name>; the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // SAMPLE: the values of the sample level. Replace them with the game's own.
  run_speed: { value: 5.5, min: 2, max: 12, step: 0.5 },    // m/s at the start
  run_top: { value: 8.5, min: 3, max: 14, step: 0.5 },      // m/s at the end
  side_speed: { value: 4, min: 1, max: 10, step: 0.5 },     // m/s to the side
  jump_speed: { value: 5, min: 2, max: 9, step: 0.1 },      // m/s off the ground
  gravity: { value: 14, min: 5, max: 30, step: 0.5 },       // m/s²
  rocks: { value: 14, min: 0, max: 40, step: 1 },           // in the way
  lives: { value: 3, min: 1, max: 9, step: 1 },
  cam_back: { value: 4.2, min: 2, max: 9, step: 0.1 },      // m
  cam_height: { value: 1.75, min: 0.5, max: 5, step: 0.05 },
  fov: { value: 58, min: 40, max: 90, step: 1 },            // degrees
  blur: { value: 0.35, min: 0, max: 1, step: 0.05 },        // speed blur at the edges
};
