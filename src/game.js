export function createGame(ballsLeft = 3) {
  return { phase: 'ready', ballsLeft, score: 0 };
}

export function launchBall(game) {
  if (game.phase !== 'ready' && game.phase !== 'ball-lost') return false;
  game.phase = 'in-play';
  return true;
}

export function loseBall(game) {
  if (game.phase !== 'in-play') return false;
  game.ballsLeft -= 1;
  game.phase = game.ballsLeft === 0 ? 'game-over' : 'ball-lost';
  return true;
}

export function addPoints(game, points) {
  if (game.phase === 'in-play') game.score += points;
}

export function pauseGame(game) {
  if (game.phase !== 'in-play') return false;
  game.phase = 'paused';
  return true;
}

export function resumeGame(game) {
  if (game.phase !== 'paused') return false;
  game.phase = 'in-play';
  return true;
}
