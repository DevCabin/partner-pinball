import { advanceBlackHole, blackHole, createBlackHoleState, enterBlackHole } from './black-hole.js';
import { advanceDock, enterDock } from './docking.js';
import { resolveFlipper } from './flippers.js';
import { makeDrainGuides, orbitalLaunch, pads, planets } from './orbital-table.js';
import { resolveBumper, stepBall } from './physics.js';
import { advanceRamp, enterRamp } from './ramp.js';
import { createUfo, stepUfo } from './ufo.js';
import { makeWallBumpers, resolveWallBumper } from './wall-bumpers.js';

export const table = { width: 300, height: 500 };
export const wall = { inset: 12, lineWidth: 4 };
export const drain = { left: 102, right: 198 };
const innerEdge = wall.inset + wall.lineWidth / 2;
const bounds = {
  left: innerEdge,
  right: table.width - innerEdge,
  top: innerEdge,
  bottom: table.height - innerEdge,
};
export const guides = makeDrainGuides(bounds, drain);
export const wallBumpers = makeWallBumpers(bounds);
export const hitFeedbackSeconds = 0.28;
export const multiballTarget = 3;
const physics = { bounds, drain, guides, gravity: 560, restitution: 0.78 };

function createBall() {
  return {
    ball: { ...orbitalLaunch },
    contacts: planets.map(() => ({ active: false })),
    hole: createBlackHoleState(),
    dock: null,
    ramp: null,
  };
}

export function createOrbitalTurn() {
  return {
    balls: [createBall()],
    blackHoleHits: 0,
    multiball: 'locked',
    planetFlashes: planets.map(() => 0),
    wallFlashes: wallBumpers.map(() => 0),
    rampLights: 0,
    ufo: createUfo(),
  };
}

function stepBallInTurn(turn, actor, flippers, dt, events) {
  const { ball, hole } = actor;
  if (actor.ramp) {
    const result = advanceRamp(ball, actor.ramp, dt);
    if (result.points) events.push({ points: result.points });
    if (result.done) {
      turn.rampLights = actor.ramp.lit;
      actor.ramp = null;
      events.push({ type: 'ramp-done' });
    }
    return;
  }
  if (hole.remaining > 0) {
    if (advanceBlackHole(ball, hole, dt)) {
      if (turn.multiball === 'armed') {
        turn.multiball = 'released';
        events.push({ type: 'multiball-released' });
      } else {
        events.push({ type: 'ejected' });
      }
    }
    return;
  }
  if (actor.dock) {
    if (advanceDock(ball, actor.dock, dt)) actor.dock = null;
    return;
  }

  const previous = { x: ball.x, y: ball.y };
  stepBall(ball, dt, physics);
  for (const [index, planet] of planets.entries()) {
    if (resolveBumper(ball, planet, actor.contacts[index]) === 'bumper-hit') {
      turn.planetFlashes[index] = hitFeedbackSeconds;
      events.push({ points: planet.points });
    }
  }
  for (const [index, bumper] of wallBumpers.entries()) {
    if (resolveWallBumper(ball, bumper)) turn.wallFlashes[index] = hitFeedbackSeconds;
  }
  for (const flipper of flippers) resolveFlipper(ball, flipper);

  actor.ramp = enterRamp(ball, previous);
  if (actor.ramp) {
    if (!turn.balls.some(other => other !== actor && other.ramp)) turn.rampLights = 0;
    events.push({ type: 'ramp-start' });
    return;
  }

  const holeOccupied = turn.balls.some(other => other !== actor && other.hole.remaining > 0);
  if (!holeOccupied && enterBlackHole(ball, hole, dt)) {
    turn.blackHoleHits++;
    const unlocked = turn.multiball === 'locked' && turn.blackHoleHits === multiballTarget;
    if (unlocked) turn.multiball = 'armed';
    events.push({ type: unlocked ? 'multiball-armed' : 'captured', points: -blackHole.penalty });
    return;
  }

  actor.dock = enterDock(ball, previous, pads);
  if (actor.dock) {
    const { pad } = actor.dock;
    events.push({ type: 'docked', name: pad.name, points: pad.points });
  }
}

function free(actor) {
  return !actor.ramp && !actor.dock && actor.hole.remaining === 0;
}

function resolveBallPair(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const overlap = a.radius + b.radius - distance;
  if (overlap <= 0) return;

  const nx = distance ? dx / distance : 1;
  const ny = distance ? dy / distance : 0;
  a.x -= nx * overlap / 2;
  a.y -= ny * overlap / 2;
  b.x += nx * overlap / 2;
  b.y += ny * overlap / 2;

  const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (closing >= 0) return;
  const impulse = -(1 + 0.85) * closing / 2;
  a.vx -= nx * impulse;
  a.vy -= ny * impulse;
  b.vx += nx * impulse;
  b.vy += ny * impulse;
}

export function stepOrbitalTurn(turn, flippers, dt) {
  const events = [];
  for (let i = 0; i < turn.planetFlashes.length; i++) {
    turn.planetFlashes[i] = Math.max(0, turn.planetFlashes[i] - dt);
  }
  for (let i = 0; i < turn.wallFlashes.length; i++) {
    turn.wallFlashes[i] = Math.max(0, turn.wallFlashes[i] - dt);
  }
  for (const actor of turn.balls) stepBallInTurn(turn, actor, flippers, dt, events);

  const [first, second] = turn.balls;
  if (second && free(first) && free(second)) resolveBallPair(first.ball, second.ball);
  turn.balls = turn.balls.filter(({ ball }) => ball.y - ball.radius < table.height);
  if (turn.balls.length) {
    const event = stepUfo(turn.ufo, turn.balls.filter(free).map(actor => actor.ball), dt);
    if (event) events.push(event);
  }

  // Queue the extra ball after the iteration so it begins on the next tick.
  if (events.some(event => event.type === 'multiball-released')) turn.balls.push(createBall());
  return events;
}
