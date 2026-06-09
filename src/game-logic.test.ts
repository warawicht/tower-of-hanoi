import { describe, it, expect } from 'vitest';
import {
  createInitialGame,
  isValidMove,
  moveDisk,
  checkWin,
  getOptimalMoves,
  solveHanoi,
  type GameState,
} from './game-logic';

describe('createInitialGame', () => {
  it('initializes towers correctly for disk count 3', () => {
    const game = createInitialGame(3);
    expect(game.towers).toEqual([[3, 2, 1], [], []]);
    expect(game.diskCount).toBe(3);
    expect(game.moves).toBe(0);
    expect(game.status).toBe('playing');
  });

  it('initializes towers correctly for disk count 5', () => {
    const game = createInitialGame(5);
    expect(game.towers).toEqual([[5, 4, 3, 2, 1], [], []]);
    expect(game.diskCount).toBe(5);
  });

  it('initializes towers correctly for disk count 8', () => {
    const game = createInitialGame(8);
    expect(game.towers).toEqual([[8, 7, 6, 5, 4, 3, 2, 1], [], []]);
  });
});

describe('isValidMove', () => {
  it('allows valid move from one tower to another', () => {
    const game = createInitialGame(3);
    expect(isValidMove(game, 0, 2)).toBe(true);
  });

  it('blocks move when source tower is empty', () => {
    const game = createInitialGame(3);
    expect(isValidMove(game, 1, 2)).toBe(false);
  });

  it('blocks move when source and target are same tower', () => {
    const game = createInitialGame(3);
    expect(isValidMove(game, 0, 0)).toBe(false);
  });

  it('blocks move when larger disk placed on smaller', () => {
    const game = createInitialGame(3);
    // Move disk 1 to tower 2, then try moving disk 2 to tower 2 (disk 1 is smaller)
    const afterFirst = moveDisk(game, 0, 2);
    expect(isValidMove(afterFirst, 0, 2)).toBe(false);
  });

  it('allows move onto empty tower', () => {
    const game = createInitialGame(3);
    expect(isValidMove(game, 0, 1)).toBe(true);
  });

  it('allows smaller disk on larger disk', () => {
    const game = createInitialGame(3);
    // Move 1 to tower 2, then move 2 to tower 1 (empty), then move 1 onto 2
    const s1 = moveDisk(game, 0, 2);
    const s2 = moveDisk(s1, 0, 1);
    expect(isValidMove(s2, 2, 1)).toBe(true);
  });

  it('blocks move when game is already solved', () => {
    // Manually construct a solved state
    const solved: GameState = {
      towers: [[], [], [3, 2, 1]],
      diskCount: 3,
      moves: 7,
      status: 'solved',
    };
    expect(isValidMove(solved, 2, 0)).toBe(false);
  });
});

describe('moveDisk', () => {
  it('updates towers correctly after valid move', () => {
    const game = createInitialGame(3);
    const next = moveDisk(game, 0, 2);
    expect(next.towers).toEqual([[3, 2], [], [1]]);
    expect(next.moves).toBe(1);
  });

  it('returns same state with invalid status for invalid move', () => {
    const game = createInitialGame(3);
    const next = moveDisk(game, 0, 0);
    expect(next.towers).toEqual(game.towers);
    expect(next.moves).toBe(0);
    expect(next.status).toBe('invalid');
  });

  it('preserves disk count across moves', () => {
    const game = createInitialGame(5);
    const next = moveDisk(game, 0, 1);
    expect(next.diskCount).toBe(5);
  });

  it('increments move counter only on valid moves', () => {
    const game = createInitialGame(3);
    const s1 = moveDisk(game, 0, 2);
    expect(s1.moves).toBe(1);
    const s2 = moveDisk(s1, 0, 0); // invalid
    expect(s2.moves).toBe(1);
  });
});

describe('checkWin', () => {
  it('detects win when all disks on final tower in correct order', () => {
    const game: GameState = {
      towers: [[], [], [3, 2, 1]],
      diskCount: 3,
      moves: 7,
      status: 'playing',
    };
    expect(checkWin(game)).toBe(true);
  });

  it('does not detect win when disks are on first tower', () => {
    const game = createInitialGame(3);
    expect(checkWin(game)).toBe(false);
  });

  it('does not detect win when disks are on middle tower', () => {
    const game: GameState = {
      towers: [[], [3, 2, 1], []],
      diskCount: 3,
      moves: 7,
      status: 'playing',
    };
    expect(checkWin(game)).toBe(false);
  });

  it('does not detect win when only some disks on final tower', () => {
    const game: GameState = {
      towers: [[3], [], [2, 1]],
      diskCount: 3,
      moves: 5,
      status: 'playing',
    };
    expect(checkWin(game)).toBe(false);
  });

  it('detects win for 8 disks', () => {
    const game: GameState = {
      towers: [[], [], [8, 7, 6, 5, 4, 3, 2, 1]],
      diskCount: 8,
      moves: 255,
      status: 'playing',
    };
    expect(checkWin(game)).toBe(true);
  });
});

describe('getOptimalMoves', () => {
  it.each([3, 4, 5, 6, 7, 8])(
    'computes optimal moves correctly for %i disks',
    (n) => {
      expect(getOptimalMoves(n)).toBe(Math.pow(2, n) - 1);
    },
  );
});

describe('solveHanoi', () => {
  it('returns 7 moves for 3 disks', () => {
    const moves = solveHanoi(3);
    expect(moves).toHaveLength(7);
  });

  it('returns 15 moves for 4 disks', () => {
    const moves = solveHanoi(4);
    expect(moves).toHaveLength(15);
  });

  it('first move for 3 disks is from tower 0 to tower 2', () => {
    const moves = solveHanoi(3);
    expect(moves[0]).toEqual([0, 2]);
  });

  it('all moves are legal when replayed', () => {
    for (const n of [3, 4, 5]) {
      const moves = solveHanoi(n);
      let game = createInitialGame(n);
      for (const [from, to] of moves) {
        expect(isValidMove(game, from, to)).toBe(true);
        game = moveDisk(game, from, to);
      }
      expect(game.status).toBe('solved');
    }
  });
});
