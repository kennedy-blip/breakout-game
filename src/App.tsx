import React, { useEffect, useRef, useState, useCallback } from 'react';

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 15;
const BALL_SIZE = 10;
const BRICK_ROWS = 5;
const BRICK_COLS = 8;
const BRICK_HEIGHT = 30;
const BRICK_WIDTH = GAME_WIDTH / BRICK_COLS;

type Brick = { x: number; y: number; active: boolean; color: string; value: number };
type PowerUp = { x: number; y: number; type: 'wide' | 'extra_life' | 'fast'; active: boolean };

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'idle' | 'running' | 'gameover' | 'won'>('idle');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);

  const gameData = useRef({
    paddleX: GAME_WIDTH / 2 - PADDLE_WIDTH / 2,
    ball: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 50, dx: 4, dy: -4 },
    bricks: [] as Brick[],
    powerUps: [] as PowerUp[],
    paddleWidth: PADDLE_WIDTH
  });

  const initLevel = useCallback((lvl: number) => {
    const newBricks = [];
    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        newBricks.push({
          x: c * BRICK_WIDTH,
          y: r * BRICK_HEIGHT + 50,
          active: true,
          color: ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'][r % 5],
          value: (BRICK_ROWS - r) * 10
        });
      }
    }
    gameData.current.bricks = newBricks;
    gameData.current.ball = { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 50, dx: 3 + lvl, dy: -(3 + lvl) };
  }, []);

  useEffect(() => {
    initLevel(level);
  }, [level, initLevel]);

  useEffect(() => {
    if (gameState !== 'running') return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const gameLoop = () => {
      // Clear
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // Paddle
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(gameData.current.paddleX, GAME_HEIGHT - 30, gameData.current.paddleWidth, PADDLE_HEIGHT);

      // Ball
      ctx.beginPath();
      ctx.arc(gameData.current.ball.x, gameData.current.ball.y, BALL_SIZE, 0, Math.PI * 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.closePath();

      // Bricks
      gameData.current.bricks.forEach(b => {
        if (b.active) {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x + 2, b.y + 2, BRICK_WIDTH - 4, BRICK_HEIGHT - 4);
        }
      });

      // Update Physics
      gameData.current.ball.x += gameData.current.ball.dx;
      gameData.current.ball.y += gameData.current.ball.dy;

      // Wall collision
      if (gameData.current.ball.x < BALL_SIZE || gameData.current.ball.x > GAME_WIDTH - BALL_SIZE) gameData.current.ball.dx *= -1;
      if (gameData.current.ball.y < BALL_SIZE) gameData.current.ball.dy *= -1;

      // Paddle collision
      if (
        gameData.current.ball.y > GAME_HEIGHT - 45 &&
        gameData.current.ball.x > gameData.current.paddleX &&
        gameData.current.ball.x < gameData.current.paddleX + gameData.current.paddleWidth
      ) {
        gameData.current.ball.dy *= -1;
      }

      // Brick collision
      gameData.current.bricks.forEach(b => {
        if (b.active && 
            gameData.current.ball.x > b.x && gameData.current.ball.x < b.x + BRICK_WIDTH &&
            gameData.current.ball.y > b.y && gameData.current.ball.y < b.y + BRICK_HEIGHT) {
          b.active = false;
          gameData.current.ball.dy *= -1;
          setScore(s => s + b.value);
        }
      });

      // Life check
      if (gameData.current.ball.y > GAME_HEIGHT) {
        if (lives > 1) {
          setLives(l => l - 1);
          gameData.current.ball = { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 50, dx: 3 + level, dy: -(3 + level) };
        } else {
          setGameState('gameover');
        }
      }

      // Win check
      if (gameData.current.bricks.every(b => !b.active)) {
        if (level < 3) {
            setLevel(l => l + 1);
        } else {
            setGameState('won');
        }
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    gameLoop();
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, lives, level]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseX = e.clientX - rect.left;
      gameData.current.paddleX = Math.max(0, Math.min(GAME_WIDTH - gameData.current.paddleWidth, mouseX - gameData.current.paddleWidth / 2));
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-100 p-4">
      <div className="flex gap-8 mb-4 text-xl font-bold text-slate-700">
        <div>Score: {score}</div>
        <div>Lives: {lives}</div>
        <div>Level: {level}</div>
      </div>
      
      <div className="relative border-4 border-slate-900 rounded-lg overflow-hidden shadow-2xl">
        <canvas 
          ref={canvasRef}
          width={GAME_WIDTH}
          height={GAME_HEIGHT}
          onMouseMove={handleMouseMove}
          className="bg-white cursor-none"
        />
        {gameState !== 'running' && (
          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white backdrop-blur-sm">
            <h2 className="text-4xl mb-4 uppercase tracking-widest font-bold">
              {gameState === 'idle' ? 'Breakout' : gameState === 'won' ? 'You Won!' : 'Game Over'}
            </h2>
            <button 
              onClick={() => {
                setScore(0);
                setLives(3);
                setLevel(1);
                setGameState('running');
                initLevel(1);
              }}
              className="px-6 py-2 bg-indigo-600 rounded-full hover:bg-indigo-500 transition-colors"
            >
              {gameState === 'idle' ? 'Start Game' : 'Play Again'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
