/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Zap, Activity, Terminal, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- CORE SYSTEM PARAMETERS ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const SYSTEM_TICK = 100;

const DATA_STREAMS = [
  {
    id: 1,
    title: "SYNTHETIC_PULSE_01",
    artist: "CORE_PROCESSOR",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: 2,
    title: "NEON_VOID_ERROR",
    artist: "VOID_ENGINE",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: 3,
    title: "DIGITAL_DECAY_LOG",
    artist: "DECAY_ALGORITHM",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  }
];

export default function App() {
  // --- ENTITY STATE ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [isSystemFailure, setIsSystemFailure] = useState(false);
  const [dataPoints, setDataPoints] = useState(0);
  const [maxDataPoints, setMaxDataPoints] = useState(0);
  const [isHalted, setIsHalted] = useState(true);
  
  const bufferRef = useRef<HTMLCanvasElement>(null);
  const processRef = useRef<number | null>(null);

  // --- AUDIO STREAM STATE ---
  const [streamIndex, setStreamIndex] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const activeStream = DATA_STREAMS[streamIndex];

  // --- LOGIC ENGINE ---
  const generateTarget = useCallback(() => {
    const newTarget = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    if (snake.some(segment => segment.x === newTarget.x && segment.y === newTarget.y)) {
      return generateTarget();
    }
    return newTarget;
  }, [snake]);

  const rebootSystem = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setIsSystemFailure(false);
    setDataPoints(0);
    setFood(generateTarget());
    setIsHalted(false);
  };

  const executeTick = useCallback(() => {
    if (isSystemFailure || isHalted) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const nextHead = {
        x: head.x + direction.x,
        y: head.y + direction.y,
      };

      // BOUNDARY_VIOLATION_CHECK
      if (
        nextHead.x < 0 || nextHead.x >= GRID_SIZE ||
        nextHead.y < 0 || nextHead.y >= GRID_SIZE ||
        prevSnake.some(segment => segment.x === nextHead.x && segment.y === nextHead.y)
      ) {
        setIsSystemFailure(true);
        if (dataPoints > maxDataPoints) setMaxDataPoints(dataPoints);
        return prevSnake;
      }

      const nextSnake = [nextHead, ...prevSnake];

      // TARGET_ACQUISITION_CHECK
      if (nextHead.x === food.x && nextHead.y === food.y) {
        setDataPoints(d => d + 1);
        setFood(generateTarget());
      } else {
        nextSnake.pop();
      }

      return nextSnake;
    });
  }, [direction, food, isSystemFailure, isHalted, dataPoints, maxDataPoints, generateTarget]);

  useEffect(() => {
    const handleInput = (e: KeyboardEvent) => {
      switch (e.key.toLowerCase()) {
        case 'arrowup':
        case 'w':
          if (direction.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'arrowdown':
        case 's':
          if (direction.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'arrowleft':
        case 'a':
          if (direction.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'arrowright':
        case 'd':
          if (direction.x === 0) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
          setIsHalted(h => !h);
          break;
      }
    };

    window.addEventListener('keydown', handleInput);
    return () => window.removeEventListener('keydown', handleInput);
  }, [direction]);

  useEffect(() => {
    processRef.current = window.setInterval(executeTick, SYSTEM_TICK);
    return () => {
      if (processRef.current) clearInterval(processRef.current);
    };
  }, [executeTick]);

  useEffect(() => {
    const canvas = bufferRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = canvas.width / GRID_SIZE;

    // CLEAR_BUFFER
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // DRAW_GRID_ARTIFACTS
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * scale, 0);
      ctx.lineTo(i * scale, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * scale);
      ctx.lineTo(canvas.width, i * scale);
      ctx.stroke();
    }

    // DRAW_TARGET
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(food.x * scale + 2, food.y * scale + 2, scale - 4, scale - 4);
    ctx.strokeStyle = '#00ffff';
    ctx.strokeRect(food.x * scale + 1, food.y * scale + 1, scale - 2, scale - 2);

    // DRAW_ENTITY
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#00ffff' : '#ff00ff';
      ctx.fillRect(segment.x * scale + 1, segment.y * scale + 1, scale - 2, scale - 2);
      
      if (index === 0) {
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(segment.x * scale + 3, segment.y * scale + 3, scale - 6, scale - 6);
      }
    });
  }, [snake, food]);

  // --- AUDIO INTERFACE ---
  const toggleStream = () => {
    if (audioRef.current) {
      if (isStreaming) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsStreaming(!isStreaming);
    }
  };

  const cycleStream = (dir: 'next' | 'prev') => {
    let nextIdx = streamIndex + (dir === 'next' ? 1 : -1);
    if (nextIdx >= DATA_STREAMS.length) nextIdx = 0;
    if (nextIdx < 0) nextIdx = DATA_STREAMS.length - 1;
    setStreamIndex(nextIdx);
    setIsStreaming(true);
  };

  useEffect(() => {
    if (isStreaming && audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
  }, [streamIndex, isStreaming]);

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 static-noise relative overflow-hidden">
      <div className="crt-overlay"></div>
      
      <div className="z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-4 items-start animate-tear">
        
        {/* LEFT_MODULE: SYSTEM_LOGS */}
        <div className="lg:col-span-3 space-y-4 order-2 lg:order-1">
          <motion.div 
            className="p-4 border-2 border-cyan bg-black/80"
          >
            <div className="flex items-center gap-2 mb-4 border-b border-cyan pb-2">
              <Terminal className="w-5 h-5 text-cyan" />
              <h2 className="text-lg font-pixel text-cyan">LOGS</h2>
            </div>
            <div className="space-y-4 font-raw">
              <div>
                <p className="text-xs text-magenta uppercase tracking-widest">DATA_POINTS</p>
                <p className="text-5xl font-bold text-cyan leading-none">{dataPoints}</p>
              </div>
              <div>
                <p className="text-xs text-magenta uppercase tracking-widest">MAX_STABILITY</p>
                <p className="text-2xl font-bold text-cyan/70">{maxDataPoints}</p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            className="p-4 border border-magenta bg-black/40"
          >
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-magenta" />
              <h2 className="text-sm font-pixel text-magenta">INPUT_MAP</h2>
            </div>
            <ul className="text-xs space-y-1 text-cyan/60 font-raw uppercase">
              <li className="flex justify-between"><span>VECTOR_Y_NEG</span> <span>W / UP</span></li>
              <li className="flex justify-between"><span>VECTOR_Y_POS</span> <span>S / DOWN</span></li>
              <li className="flex justify-between"><span>VECTOR_X_NEG</span> <span>A / LEFT</span></li>
              <li className="flex justify-between"><span>VECTOR_X_POS</span> <span>D / RIGHT</span></li>
              <li className="flex justify-between"><span>HALT_PROCESS</span> <span>SPACE</span></li>
            </ul>
          </motion.div>
        </div>

        {/* CENTER_MODULE: VISUAL_BUFFER */}
        <div className="lg:col-span-6 flex flex-col items-center order-1 lg:order-2">
          <h1 className="text-4xl font-pixel mb-6 text-magenta glitch-text" data-text="NEON_SNAKE_V2.0">
            NEON_SNAKE_V2.0
          </h1>
          
          <div className="relative border-4 border-cyan p-1 bg-magenta/10">
            <canvas
              ref={bufferRef}
              width={400}
              height={400}
              className="bg-black"
            />
            
            <AnimatePresence>
              {(isSystemFailure || isHalted) && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20"
                >
                  {isSystemFailure ? (
                    <div className="text-center p-4 border-2 border-magenta animate-pulse">
                      <ShieldAlert className="w-12 h-12 text-magenta mx-auto mb-4" />
                      <h2 className="text-3xl font-pixel text-magenta mb-2 glitch-text" data-text="SYSTEM_FAILURE">SYSTEM_FAILURE</h2>
                      <p className="text-cyan font-raw mb-6 text-xl">ERROR_CODE: {dataPoints}_SEG_FAULT</p>
                      <button 
                        onClick={rebootSystem}
                        className="px-6 py-2 border-2 border-cyan bg-cyan text-black font-pixel text-xs hover:bg-black hover:text-cyan transition-colors"
                      >
                        INIT_REBOOT
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <h2 className="text-3xl font-pixel text-cyan mb-6 glitch-text" data-text="PROCESS_HALTED">PROCESS_HALTED</h2>
                      <button 
                        onClick={() => setIsHalted(false)}
                        className="px-6 py-2 border-2 border-magenta bg-magenta text-black font-pixel text-xs hover:bg-black hover:text-magenta transition-colors"
                      >
                        RESUME_EXECUTION
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT_MODULE: AUDIO_PROCESSOR */}
        <div className="lg:col-span-3 space-y-4 order-3">
          <motion.div 
            className="p-4 border-2 border-magenta bg-black/80"
          >
            <div className="flex items-center gap-2 mb-6 border-b border-magenta pb-2">
              <Zap className="w-5 h-5 text-magenta" />
              <h2 className="text-lg font-pixel text-magenta">AUDIO_CORE</h2>
            </div>

            <div className="aspect-square w-full bg-black border border-cyan/30 mb-4 flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,0,255,0.1)_0%,transparent_70%)]"></div>
              <motion.div 
                animate={{ 
                  rotate: isStreaming ? 360 : 0,
                  scale: isStreaming ? [1, 1.05, 1] : 1
                }}
                transition={{ 
                  rotate: { repeat: Infinity, duration: 5, ease: "linear" },
                  scale: { repeat: Infinity, duration: 0.5 }
                }}
                className="w-24 h-24 border-2 border-cyan flex items-center justify-center"
              >
                <div className="w-16 h-16 border border-magenta flex items-center justify-center">
                  <div className={`w-4 h-4 ${isStreaming ? 'bg-magenta animate-ping' : 'bg-cyan/20'}`}></div>
                </div>
              </motion.div>
            </div>

            <div className="mb-6 font-raw">
              <h3 className="font-bold text-cyan text-xl truncate">{activeStream.title}</h3>
              <p className="text-magenta text-sm">{activeStream.artist}</p>
            </div>

            <div className="flex items-center justify-center gap-4">
              <button onClick={() => cycleStream('prev')} className="text-cyan hover:text-magenta transition-colors">
                <SkipBack className="w-5 h-5" />
              </button>
              <button 
                onClick={toggleStream}
                className="p-3 border-2 border-cyan text-cyan hover:bg-cyan hover:text-black transition-all"
              >
                {isStreaming ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <button onClick={() => cycleStream('next')} className="text-cyan hover:text-magenta transition-colors">
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <audio 
              ref={audioRef} 
              src={activeStream.url} 
              onEnded={() => cycleStream('next')}
            />
          </motion.div>

          {/* STREAM_LIST */}
          <motion.div 
            className="p-2 border border-cyan/30 bg-black/20"
          >
            <h4 className="text-[10px] font-pixel text-cyan/40 mb-2 px-1">STREAM_QUEUE</h4>
            <div className="space-y-1">
              {DATA_STREAMS.map((stream, idx) => (
                <button
                  key={stream.id}
                  onClick={() => {
                    setStreamIndex(idx);
                    setIsStreaming(true);
                  }}
                  className={`w-full flex items-center gap-2 p-1 text-left transition-colors ${
                    idx === streamIndex ? 'bg-cyan/20 border-l-2 border-cyan' : 'hover:bg-magenta/10'
                  }`}
                >
                  <div className="font-raw text-xs">
                    <p className={`${idx === streamIndex ? 'text-cyan' : 'text-cyan/40'}`}>{stream.title}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
