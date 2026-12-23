// Draws a muggu: one chalk line that goes around every dot and ends where it began.
//
// The line is made of quarter turns. Every dot has four sides, and a quarter turn
// takes the line from one side to the next. Between two neighbouring dots there is
// a gate, and the gate decides what the line does there:
//   CROSS - go over to the other dot, and circle it the other way round
//   STAY  - keep circling the same dot
//   PASS  - run along both dots without crossing
// Other gates give another muggu. The gates are picked from the song's id, so a
// song always gets the same drawing.

const [CROSS, STAY, PASS] = [0, 1, 2];
const LUCKY_DRAW = [CROSS, CROSS, CROSS, CROSS, STAY, PASS]; // mostly crossings, like a real muggu

const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, below, left, above
const across = (side) => (side + 2) % 4;

const SHAPES = [
  { size: 5, has: () => true }, // a square
  { size: 5, has: (col, row) => col % 4 !== 0 || row % 4 !== 0 }, // a square without its corners
  { size: 5, has: (col, row) => Math.abs(col - 2) + Math.abs(row - 2) <= 2 }, // rows of 1, 3, 5, 3, 1
  { size: 7, has: (col, row) => Math.abs(col - 3) + Math.abs(row - 3) <= 3 }, // rows of 1, 3, 5, 7, 5, 3, 1
];

// The places that must look the same. In thousands of tries, no muggu with both of
// these at once came out as a single line, so each drawing uses one of them.
const SYMMETRIES = [
  (x, y) => [[x, y], [-y, x], [-x, -y], [y, -x]], // the same after a quarter turn
  (x, y) => [[x, y], [-x, y], [x, -y], [-x, -y]], // the same in two mirrors
];

// Lists the dots, who stands next to whom, and which gates have to match.
const makeGrid = (cols, rows, has, symmetry) => {
  const dots = [];
  const numberAt = {};
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (!has(col, row)) continue;
      numberAt[[col, row]] = dots.length;
      dots.push({ col, row });
    }
  }

  // Both lists hold four entries for each dot, one per side.
  const neighbour = [];
  const gateNumber = [];
  const gates = {};
  for (const { col, row } of dots) {
    for (const [dx, dy] of SIDES) {
      const next = numberAt[[col + dx, row + dy]];
      neighbour.push(next);
      const places = symmetry(2 * col + 1 - cols + dx, 2 * row + 1 - rows + dy);
      const key = places.map(String).sort()[0];
      if (next !== undefined) gates[key] ??= Object.keys(gates).length;
      gateNumber.push(next === undefined ? undefined : gates[key]);
    }
  }
  return { cols, rows, dots, neighbour, gateNumber, gateCount: Object.keys(gates).length };
};

// Follows the chalk through the gates. Returns the steps of every closed line.
const trace = ({ dots, neighbour, gateNumber }, gates) => {
  const gateAt = (dot, side) => gates[gateNumber[dot * 4 + side]] ?? STAY; // the edge has no gate
  const drawn = new Set();
  const lines = [];

  for (let first = 0; first < dots.length; first += 1) {
    for (const start of [2, 3, 0, 1]) {
      if (drawn.has(first * 4 + start)) continue;
      const line = [];
      let [dot, from, turn] = [first, start, 1]; // turn: 1 is clockwise, -1 the other way

      for (;;) {
        const to = (from + turn + 4) % 4;
        const quarter = dot * 4 + (turn === 1 ? from : to);
        if (drawn.has(quarter)) break;
        drawn.add(quarter);

        const gate = gateAt(dot, to);
        line.push({ dot, from, to, turn, enters: gateAt(dot, from), leaves: gate });
        from = to;
        if (gate === STAY) continue;
        dot = neighbour[dot * 4 + to];
        from = across(to);
        if (gate === CROSS) turn = -turn;
      }
      lines.push(line);
    }
  }
  return lines;
};

// Which way the chalk moves when it touches one side of a dot.
const heading = (step, side, gate, outward) => {
  const [x, y] = SIDES[side];
  if (gate === STAY) return [-y * step.turn, x * step.turn];
  if (gate === PASS) return [x * outward, y * outward];
  const [fromX, fromY] = SIDES[step.from];
  const [toX, toY] = SIDES[step.to];
  return [(toX - fromX) * Math.SQRT1_2, (toY - fromY) * Math.SQRT1_2];
};

const ROUND = 0.5523; // the handle length that bends a curve into a quarter circle

// "unit" is half the distance between two dots.
const toPath = (line, place, unit) => {
  const text = (...numbers) => numbers.map((value) => Math.round(value * 100) / 100).join(" ");
  const touch = (dot, side) => [place(dot).x + SIDES[side][0] * unit, place(dot).y + SIDES[side][1] * unit];
  const reach = unit * ROUND;

  const curves = line.map((step) => {
    const [x1, y1] = touch(step.dot, step.from);
    const [x2, y2] = touch(step.dot, step.to);
    const [ax, ay] = heading(step, step.from, step.enters, -1);
    const [bx, by] = heading(step, step.to, step.leaves, 1);
    return `C${text(x1 + ax * reach, y1 + ay * reach, x2 - bx * reach, y2 - by * reach, x2, y2)}`;
  });
  return `M${text(...touch(line[0].dot, line[0].from))}${curves.join("")}Z`;
};

const draw = ({ cols, rows, dots }, lines, { unit, margin }) => {
  const place = (dot) => ({
    x: margin + unit * (2 * dots[dot].col + 1),
    y: margin + unit * (2 * dots[dot].row + 1),
  });
  return {
    width: 2 * (unit * cols + margin),
    height: 2 * (unit * rows + margin),
    dots: dots.map((_, dot) => place(dot)),
    path: lines.map((line) => toPath(line, place, unit)).join(""),
    lines: lines.length,
  };
};

// Random numbers that are always the same for the same text.
const randomFrom = (text) => {
  let state = 2166136261;
  for (const letter of String(text)) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const grids = SHAPES.flatMap(({ size, has }) => SYMMETRIES.map((same) => makeGrid(size, size, has, same)));
const finished = new Map();

// The muggu of one song. About every fourth try gives a single line, so 200 tries are plenty.
export const mugguFor = (id) => {
  if (finished.has(id)) return finished.get(id);
  const random = randomFrom(id);
  const pick = (list) => list[Math.floor(random() * list.length)];

  const grid = pick(grids);
  let lines;
  for (let tries = 0; tries < 200 && lines?.length !== 1; tries += 1) {
    lines = trace(grid, Array.from({ length: grid.gateCount }, () => pick(LUCKY_DRAW)));
  }
  const muggu = draw(grid, lines, { unit: 10, margin: 3 });
  finished.set(id, muggu);
  return muggu;
};

// One row of dots with the line woven around them: the timeline of a song.
export const braid = (count, { unit, margin }) => {
  const grid = makeGrid(count, 1, () => true, (x, y) => [[x, y]]);
  return draw(grid, trace(grid, Array(grid.gateCount).fill(CROSS)), { unit, margin });
};
