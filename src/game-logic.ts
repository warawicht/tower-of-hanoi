export interface GameState {
  towers: number[][];
  diskCount: number;
  moves: number;
  status: 'playing' | 'invalid' | 'solved';
}

export function createInitialGame(diskCount: number): GameState {
  const firstTower: number[] = [];
  for (let i = diskCount; i >= 1; i--) {
    firstTower.push(i);
  }
  return {
    towers: [firstTower, [], []],
    diskCount,
    moves: 0,
    status: 'playing',
  };
}

export function isValidMove(game: GameState, from: number, to: number): boolean {
  if (game.status === 'solved') return false;
  if (from === to) return false;

  const source = game.towers[from];
  if (!source || source.length === 0) return false;

  const target = game.towers[to];
  if (!target) return false;

  const diskToMove = source[source.length - 1]!;
  if (target.length > 0) {
    const topTarget = target[target.length - 1]!;
    if (diskToMove > topTarget) return false;
  }

  return true;
}

export function moveDisk(game: GameState, from: number, to: number): GameState {
  if (!isValidMove(game, from, to)) {
    return { ...game, status: 'invalid' };
  }

  const newTowers = game.towers.map((t) => [...t]);
  const disk = newTowers[from]!.pop()!;
  newTowers[to]!.push(disk);

  const updated: GameState = {
    towers: newTowers,
    diskCount: game.diskCount,
    moves: game.moves + 1,
    status: 'playing',
  };

  if (checkWin(updated)) {
    updated.status = 'solved';
  }

  return updated;
}

export function checkWin(game: GameState): boolean {
  const finalTower = game.towers[2];
  if (!finalTower || finalTower.length !== game.diskCount) return false;

  for (let i = 0; i < finalTower.length; i++) {
    if (finalTower[i] !== game.diskCount - i) return false;
  }

  return true;
}

export function getOptimalMoves(diskCount: number): number {
  return Math.pow(2, diskCount) - 1;
}

export function solveHanoi(
  diskCount: number,
  from: number = 0,
  to: number = 2,
  aux: number = 1,
): [number, number][] {
  if (diskCount === 0) return [];
  return [
    ...solveHanoi(diskCount - 1, from, aux, to),
    [from, to],
    ...solveHanoi(diskCount - 1, aux, to, from),
  ];
}
