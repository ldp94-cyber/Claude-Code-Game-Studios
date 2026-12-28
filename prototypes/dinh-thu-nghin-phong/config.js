// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // which thousand rooms: every room is made from its number and this
  candle_teach: { value: 2.2, min: 1, max: 5, step: 0.1 },        // rooms 1-4: candle time, in times of the room's estimated work
  candle_early: { value: 1.55, min: 0.8, max: 3, step: 0.05 },    // room 5
  candle_late: { value: 1.15, min: 0.6, max: 3, step: 0.05 },     // room 1000
  wrong_cost: { value: 0.1, min: 0, max: 0.5, step: 0.01 },       // share of the whole candle a wrong answer burns
  reveal_cost: { value: 0.15, min: 0, max: 0.6, step: 0.01 },     // share of the candle a piece of the answer burns
  nudge_after: { value: 45, min: 10, max: 300, step: 5 },         // seconds without a touch before the hint button glows
  hint_cost: { value: 0.07, min: 0, max: 0.5, step: 0.01 },       // share of the candle a hint burns
  stranger_burn: { value: 1.45, min: 1, max: 4, step: 0.05 },     // how much faster the candle burns while he stands there
  stranger_gift: { value: 0.04, min: 0, max: 0.3, step: 0.01 },   // share of the candle given back for facing him
  star3_left: { value: 0.45, min: 0, max: 1, step: 0.05 },        // candle left for three stars (and no hint used)
  star2_left: { value: 0.2, min: 0, max: 1, step: 0.05 },         // candle left for two stars
  skip_after: { value: 3, min: 1, max: 10, step: 1 },             // losses in one room before it can be passed over
  ritual_beat: { value: 0.72, min: 0.25, max: 1.5, step: 0.01 },  // seconds a stone at room 1; it quickens with difficulty
  candle_light: { value: 105, min: 10, max: 300, step: 5 },        // brightness of a full candle
  dim_floor: { value: 0.34, min: 0.05, max: 1, step: 0.01 },      // share of that light left as the candle dies
  room_light: { value: 1.7, min: 0, max: 4, step: 0.05 },         // the moonlight and the room's own glow
  sky_light: { value: 1.1, min: 0, max: 3, step: 0.05 },         // the night sky picture's share, seen best in metal and varnish
  fog: { value: 0.028, min: 0, max: 0.12, step: 0.002 },          // density per metre
  turn_speed: { value: 0.0065, min: 0.001, max: 0.02, step: 0.0005 }, // radians a pixel dragged
  key_turn: { value: 1.7, min: 0.3, max: 5, step: 0.1 },          // radians a second on the arrow keys
  gravity: { value: 9.8, min: 1, max: 25, step: 0.2 },            // metres a second, each second
  grab_pull: { value: 11, min: 3, max: 25, step: 0.5 },           // how tightly a dragged thing follows the hand
  throw_speed: { value: 6.5, min: 1, max: 9, step: 0.5 },         // fastest a thing leaves the hand, metres a second
  look_time: { value: 2.6, min: 0.8, max: 6, step: 0.1 },         // seconds a found thing is held up to be looked at
  loose_things: { value: 5, min: 0, max: 10, step: 1 },           // things without a secret in rooms that are not a search
  heap_share: { value: 0.4, min: 0, max: 0.7, step: 0.05 },       // share of a search room's objects that fall in a heap
  ghost_push: { value: 4.2, min: 0, max: 9, step: 0.2 },          // how hard he throws things about when he appears
  jolt: { value: 1.5, min: 0, max: 5, step: 0.1 },                // how high things jump at a wrong answer
  volume: { value: 0.95, min: 0, max: 1, step: 0.05 },             // the whole mix; the player's own slider multiplies it
  loudness: { value: 1.6, min: 0.5, max: 6, step: 0.1 },          // push into the limiter: higher is louder and denser
  echo: { value: 0.22, min: 0, max: 0.8, step: 0.02 },            // how much of the hall answers each sound
  storm_every: { value: 11, min: 5, max: 40, step: 1 },           // seconds between lightning on the title
};
