import { useState, useCallback, useRef, useEffect } from 'react';
import {
  createInitialGame,
  isValidMove,
  moveDisk,
  getOptimalMoves,
  solveHanoi,
  type GameState,
} from './game-logic';
import { useTimer } from './use-timer';
import './App.css';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const DISK_COLORS = [
  '#e74c3c',
  '#e67e22',
  '#f1c40f',
  '#2ecc71',
  '#1abc9c',
  '#3498db',
  '#9b59b6',
  '#e91e63',
];

interface MoveLog {
  disk: number;
  from: number;
  to: number;
}

const TOWER_NAMES = ['A', 'B', 'C'];

export function App() {
  const [diskCount, setDiskCount] = useState(3);
  const [game, setGame] = useState<GameState>(() => createInitialGame(3));
  const [selectedTower, setSelectedTower] = useState<number | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [moveLog, setMoveLog] = useState<MoveLog[]>([]);
  const timer = useTimer();
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [moveLog]);
  const solveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cancelAutoSolve = useCallback(() => {
    if (solveIntervalRef.current) {
      clearInterval(solveIntervalRef.current);
      solveIntervalRef.current = null;
    }
    setIsSolving(false);
  }, []);

  const handleTowerClick = useCallback(
    (towerIndex: number) => {
      if (game.status === 'solved' || isSolving) return;

      // Always clear invalid status on any interaction
      const currentGame =
        game.status === 'invalid'
          ? { ...game, status: 'playing' as const }
          : game;

      if (selectedTower === null) {
        setGame(currentGame);
        if (currentGame.towers[towerIndex]!.length > 0) {
          setSelectedTower(towerIndex);
        }
        return;
      }

      if (selectedTower === towerIndex) {
        setSelectedTower(null);
        setGame(currentGame);
        return;
      }

      if (isValidMove(currentGame, selectedTower, towerIndex)) {
        const next = moveDisk(currentGame, selectedTower, towerIndex);
        setGame(next);
        const disk = currentGame.towers[selectedTower]![currentGame.towers[selectedTower]!.length - 1]!;
        setMoveLog((log) => [...log, { disk, from: selectedTower, to: towerIndex }]);
        if (next.status === 'solved') {
          timer.stop();
        } else {
          timer.start();
        }
      } else {
        setGame({ ...currentGame, status: 'invalid' });
      }
      setSelectedTower(null);
    },
    [game, selectedTower, timer],
  );

  const handleRestart = () => {
    cancelAutoSolve();
    setGame(createInitialGame(game.diskCount));
    setSelectedTower(null);
    setMoveLog([]);
    timer.reset();
  };

  const handleNewGame = () => {
    cancelAutoSolve();
    setGame(createInitialGame(diskCount));
    setSelectedTower(null);
    setMoveLog([]);
    timer.reset();
  };

  const handleAutoSolve = () => {
    if (isSolving || game.status === 'solved') return;

    // Reset to initial state first, then solve
    const initial = createInitialGame(game.diskCount);
    const moves = solveHanoi(game.diskCount);
    setGame(initial);
    setSelectedTower(null);
    setMoveLog([]);
    setIsSolving(true);
    timer.reset();
    timer.start();

    let step = 0;
    let currentGame = initial;
    solveIntervalRef.current = setInterval(() => {
      if (step >= moves.length) {
        clearInterval(solveIntervalRef.current!);
        solveIntervalRef.current = null;
        setIsSolving(false);
        timer.stop();
        return;
      }
      const [from, to] = moves[step]!;
      const disk = currentGame.towers[from]![currentGame.towers[from]!.length - 1]!;
      currentGame = moveDisk(currentGame, from, to);
      setGame(currentGame);
      setMoveLog((log) => [...log, { disk, from, to }]);
      step++;
      if (step >= moves.length) {
        clearInterval(solveIntervalRef.current!);
        solveIntervalRef.current = null;
        setIsSolving(false);
      }
    }, 500);
  };

  const statusText =
    game.status === 'solved'
      ? '🎉 Solved!'
      : game.status === 'invalid'
        ? 'Invalid move'
        : 'Playing';

  return (
    <div className="app">
      <h1 className="title">Tower of Hanoi</h1>

      <div className="controls">
        <label className="disk-selector">
          Disk count:{' '}
          <select
            aria-label="disk count"
            value={diskCount}
            onChange={(e) => setDiskCount(Number(e.target.value))}
          >
            {[3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button onClick={handleNewGame}>New Game</button>
        <button onClick={handleRestart}>Restart</button>
        <button onClick={handleAutoSolve} disabled={isSolving || game.status === 'solved'}>
          Auto Solve
        </button>
      </div>

      <div className="stats">
        <span>Moves: {game.moves}</span>
        <span>Optimal: {getOptimalMoves(game.diskCount)}</span>
        <span>{formatTime(timer.elapsedSeconds)}</span>
      </div>

      <div
        role="status"
        className={`status status-${game.status}`}
      >
        {statusText}
      </div>

      <div className="board">
        {game.towers.map((tower, i) => (
          <button
            key={i}
            aria-label={`tower ${i}`}
            className={`tower ${selectedTower === i ? 'tower-selected' : ''}`}
            onClick={() => handleTowerClick(i)}
          >
            <div className="peg">
              <div className="disks">
                {tower.map((disk) => (
                  <div
                    key={disk}
                    className="disk"
                    style={{
                      width: `${20 + disk * 18}px`,
                      background: DISK_COLORS[(disk - 1) % DISK_COLORS.length] ?? '#888',
                    }}
                  />
                ))}
              </div>
            </div>
            <span className="tower-label">{i === 0 ? 'A' : i === 1 ? 'B' : 'C'}</span>
          </button>
        ))}
      </div>

      {moveLog.length > 0 && (
        <div className="log-panel" aria-label="move log">
          <h3 className="log-title">Move History</h3>
          <ol className="log-list">
            {moveLog.map((entry, i) => (
              <li key={i} className="log-entry">
                <span className="log-disk" style={{ color: DISK_COLORS[(entry.disk - 1) % DISK_COLORS.length] }}>
                  ●
                </span>{' '}
                Disk {entry.disk}: {TOWER_NAMES[entry.from]} → {TOWER_NAMES[entry.to]}
              </li>
            ))}
            <div ref={logEndRef} />
          </ol>
        </div>
      )}
    </div>
  );
}
