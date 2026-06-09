import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { App } from './App';

describe('App – UI interaction tests', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders initial game state', () => {
    render(<App />);
    expect(screen.getByText(/Tower of Hanoi/i)).toBeInTheDocument();
    expect(screen.getByText(/Moves: 0/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/disk count/i)).toHaveValue('3');
    expect(screen.getByText(/Optimal: 7/i)).toBeInTheDocument();
  });

  it('selecting source tower then destination performs valid move', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/Moves: 1/i)).toBeInTheDocument();
  });

  it('clicking same selected tower deselects', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    expect(screen.getByText(/Moves: 0/i)).toBeInTheDocument();
  });

  it('invalid move shows status feedback', () => {
    render(<App />);
    // Move disk 1 from tower 0 to tower 2
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/Moves: 1/i)).toBeInTheDocument();
    // Now try to put disk 2 on top of disk 1 on tower 2 (invalid)
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/invalid/i)).toBeInTheDocument();
    // Moves should still be 1
    expect(screen.getByText(/Moves: 1/i)).toBeInTheDocument();
  });

  it('invalid status clears on next valid move', () => {
    render(<App />);
    // Trigger invalid move
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/invalid/i)).toBeInTheDocument();
    // Valid move should clear invalid
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 1/i));
    expect(screen.getByText(/Playing/i)).toBeInTheDocument();
  });

  it('invalid status clears when clicking empty tower', () => {
    render(<App />);
    // Trigger invalid move
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/invalid/i)).toBeInTheDocument();
    // Click empty tower 1 — should clear invalid, no tower selected
    fireEvent.click(screen.getByLabelText(/tower 1/i));
    expect(screen.getByText(/Playing/i)).toBeInTheDocument();
  });

  it('move counter increments only on valid move', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/Moves: 1/i)).toBeInTheDocument();
    // Invalid
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/Moves: 1/i)).toBeInTheDocument();
    // Valid
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 1/i));
    expect(screen.getByText(/Moves: 2/i)).toBeInTheDocument();
  });

  it('restart resets progress while keeping current disk count', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/Moves: 1/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /restart/i }));
    expect(screen.getByText(/Moves: 0/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/disk count/i)).toHaveValue('3');
  });

  it('new game uses selected disk count', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText(/disk count/i), {
      target: { value: '5' },
    });
    fireEvent.click(screen.getByRole('button', { name: /new game/i }));
    expect(screen.getByText(/Optimal: 31/i)).toBeInTheDocument();
    expect(screen.getByText(/Moves: 0/i)).toBeInTheDocument();
  });

  it('timer starts on first valid move, not on initial render', async () => {
    render(<App />);
    expect(screen.getByText(/0:00/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText(/0:01/i)).toBeInTheDocument();
  });

  it('timer resets on restart', async () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText(/0:03/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /restart/i }));
    expect(screen.getByText(/0:00/i)).toBeInTheDocument();
  });

  it('solved state is shown when puzzle is completed', () => {
    render(<App />);
    // Solve 3-disk puzzle in 7 moves
    const moves: [number, number][] = [
      [0, 2],
      [0, 1],
      [2, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [0, 2],
    ];
    for (const [from, to] of moves) {
      fireEvent.click(screen.getByLabelText(`tower ${from}`));
      fireEvent.click(screen.getByLabelText(`tower ${to}`));
    }
    expect(screen.getByText(/solved/i)).toBeInTheDocument();
  });

  it('timer stops when puzzle is solved', async () => {
    render(<App />);
    const solveMoves: [number, number][] = [
      [0, 2],
      [0, 1],
      [2, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [0, 2],
    ];
    for (const [from, to] of solveMoves) {
      fireEvent.click(screen.getByLabelText(`tower ${from}`));
      fireEvent.click(screen.getByLabelText(`tower ${to}`));
    }
    // Advance time — timer should NOT increment because game is solved
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    // Timer should still show 0:00 (never started advancing because moves happen instantly in test)
    // Actually timer started on first move, so let's check it doesn't advance past the solve point
    const timerText = screen.getByText(/\d+:\d+/).textContent;
    expect(timerText).toBe('0:00');
  });

  it('disk count selector has range 3 to 8', () => {
    render(<App />);
    const selector = screen.getByLabelText(/disk count/i) as HTMLSelectElement;
    const options = Array.from(selector.options).map((o) => o.value);
    expect(options).toEqual(['3', '4', '5', '6', '7', '8']);
  });

  it('clicking empty tower with no selection does nothing', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 1/i));
    expect(screen.getByText(/Moves: 0/i)).toBeInTheDocument();
    expect(screen.getByText(/Playing/i)).toBeInTheDocument();
  });

  it('no further moves after solve', () => {
    render(<App />);
    const solveMoves: [number, number][] = [
      [0, 2],
      [0, 1],
      [2, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [0, 2],
    ];
    for (const [from, to] of solveMoves) {
      fireEvent.click(screen.getByLabelText(`tower ${from}`));
      fireEvent.click(screen.getByLabelText(`tower ${to}`));
    }
    expect(screen.getByText(/Moves: 7/i)).toBeInTheDocument();
    // Try to move after solve — should be blocked
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    expect(screen.getByText(/Moves: 7/i)).toBeInTheDocument();
  });

  it('auto solve button renders', () => {
    render(<App />);
    expect(
      screen.getByRole('button', { name: /auto solve/i }),
    ).toBeInTheDocument();
  });

  it('auto solve plays through all moves and shows solved', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /auto solve/i }));
    // Advance through all 7 moves (500ms each)
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText(/solved/i)).toBeInTheDocument();
    expect(screen.getByText(/Moves: 7/i)).toBeInTheDocument();
  });

  it('auto solve button is disabled while solving', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /auto solve/i }));
    expect(
      screen.getByRole('button', { name: /auto solve/i }),
    ).toBeDisabled();
    // Let it finish — after solve, button stays disabled because game is solved
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText(/solved/i)).toBeInTheDocument();
    // Restart to re-enable
    fireEvent.click(screen.getByRole('button', { name: /restart/i }));
    expect(
      screen.getByRole('button', { name: /auto solve/i }),
    ).not.toBeDisabled();
  });

  it('restart cancels auto solve and resets', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /auto solve/i }));
    // Advance partway (2 moves)
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    // Restart should cancel and reset
    fireEvent.click(screen.getByRole('button', { name: /restart/i }));
    expect(screen.getByText(/Moves: 0/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /auto solve/i }),
    ).not.toBeDisabled();
  });

  it('move log shows after a valid move', () => {
    render(<App />);
    // Move disk 1 from A to C
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getByText(/Disk 1.*A.*C/i)).toBeInTheDocument();
  });

  it('move log shows multiple moves in order', () => {
    render(<App />);
    // Move 1: A → C
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    // Move 2: A → B
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 1/i));
    const logItems = screen.getAllByRole('listitem');
    expect(logItems).toHaveLength(2);
    expect(logItems[0]!).toHaveTextContent(/Disk 1.*A.*C/);
    expect(logItems[1]!).toHaveTextContent(/Disk 2.*A.*B/);
  });

  it('move log resets on restart', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /restart/i }));
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('move log resets on new game', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText(/tower 0/i));
    fireEvent.click(screen.getByLabelText(/tower 2/i));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /new game/i }));
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('auto solve logs all moves', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /auto solve/i }));
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    const logItems = screen.getAllByRole('listitem');
    expect(logItems).toHaveLength(7);
  });
});
