// PROTOTYPE - NOT FOR PRODUCTION
// Question: Cảm giác lao dốc và ôm cua sát đường có mượt và đã không?
// Date: 2026-12-29
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // speed
  start_speed: { value: 13, min: 5, max: 25, step: 1 },     // m/s off the start line
  gravity_pull: { value: 5.2, min: 2, max: 9, step: 0.1 },  // m/s² at an average slope
  stand_top: { value: 25, min: 15, max: 35, step: 0.5 },    // m/s the wind holds a standing rider to
  tuck_top: { value: 34.5, min: 20, max: 45, step: 0.5 },   // m/s in a full tuck
  // steering
  steer_accel: { value: 11, min: 4, max: 20, step: 0.5 },   // m/s² sideways at full lean
  grip: { value: 12.5, min: 6, max: 25, step: 0.5 },        // m/s² the wheels hold before running wide
  lean_time: { value: 0.16, min: 0.05, max: 0.5, step: 0.01 }, // s to reach the asked lean
  road_help: { value: 0.8, min: 0, max: 1, step: 0.05 },    // how much of the bend is followed for you
  straighten: { value: 1.7, min: 0, max: 5, step: 0.1 },    // 1/s back to the road's line, hands off
  // slide
  slide_brake: { value: 7.5, min: 2, max: 16, step: 0.5 },  // m/s² lost in a slide
  slide_grip: { value: 21, min: 10, max: 35, step: 0.5 },   // m/s² of turn a slide can hold
  slide_points: { value: 9, min: 1, max: 40, step: 1 },     // points a metre
  // trouble
  shoulder_drag: { value: 6, min: 0, max: 15, step: 0.5 },  // m/s² on the gravel
  crash_edge: { value: 5.9, min: 4.5, max: 9, step: 0.1 },  // m from the middle where a fall starts
  crash_time: { value: 1.9, min: 0.8, max: 4, step: 0.1 },  // s down
  near_miss: { value: 1.7, min: 0.5, max: 3, step: 0.1 },   // m between you and a car's side
  near_points: { value: 250, min: 50, max: 1000, step: 50 },
  cars: { value: 7, min: 0, max: 16, step: 1 },             // cars on the hill
  car_speed: { value: 12, min: 4, max: 25, step: 1 },       // m/s
  rival_pace: { value: 0.93, min: 0.6, max: 1.2, step: 0.01 }, // the rival's speed next to a clean run
  // view
  cam_back: { value: 3.5, min: 2, max: 8, step: 0.1 },      // m
  cam_height: { value: 1.55, min: 0.5, max: 4, step: 0.05 },
  fov_slow: { value: 56, min: 40, max: 80, step: 1 },       // degrees
  fov_fast: { value: 74, min: 50, max: 100, step: 1 },
  blur: { value: 0.5, min: 0, max: 1, step: 0.05 },         // speed blur at the edges
};
