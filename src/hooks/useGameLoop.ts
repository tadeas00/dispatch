import { useEffect, useRef } from 'react'
import { useDispatchStore, type GameSpeed } from '../store/dispatchStore'

interface UseGameLoopOptions {
  tickIntervalMs?: number // Volitelný parametr pro zpětnou kompatibilitu
}

/**
 * Formátování herního času ze sekund do 24h denního času (HH:MM:SS)
 */
export const formatGameTime = (seconds: number): string => {
  const normalizedSeconds = ((Math.floor(seconds) % 86400) + 86400) % 86400
  const hours = Math.floor(normalizedSeconds / 3600)
  const minutes = Math.floor((normalizedSeconds % 3600) / 60)
  const secs = normalizedSeconds % 60

  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`
}

/**
 * Custom hook pro správu plynulé herní smyčky dispečinku (60 FPS přes requestAnimationFrame)
 */
export const useGameLoop = (_options: UseGameLoopOptions = {}) => {
  const updateTick = useDispatchStore((state) => state.updateTick)
  const isPaused = useDispatchStore((state) => state.isPaused)
  const gameSpeed = useDispatchStore((state) => state.gameSpeed)
  const gameTime = useDispatchStore((state) => state.gameTime)
  const togglePause = useDispatchStore((state) => state.togglePause)
  const setPaused = useDispatchStore((state) => state.setPaused)
  const setGameSpeed = useDispatchStore((state) => state.setGameSpeed)
  const resetGame = useDispatchStore((state) => state.resetGame)

  const lastTimeRef = useRef<number | null>(null)
  const animFrameIdRef = useRef<number | null>(null)

  useEffect(() => {
    if (isPaused) {
      lastTimeRef.current = null
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current)
        animFrameIdRef.current = null
      }
      return
    }

    lastTimeRef.current = performance.now()

    const loop = (now: number) => {
      const previous = lastTimeRef.current ?? now
      const elapsedSec = (now - previous) / 1000
      lastTimeRef.current = now

      // Ochrana proti nečekaným skokům času (např. při uspání záložky nebo lagu, max 0.1s na snímek)
      if (elapsedSec > 0) {
        const clampedDelta = Math.min(elapsedSec, 0.1)
        updateTick(clampedDelta)
      }

      animFrameIdRef.current = requestAnimationFrame(loop)
    }

    animFrameIdRef.current = requestAnimationFrame(loop)

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current)
        animFrameIdRef.current = null
      }
    }
  }, [isPaused, updateTick])

  return {
    gameTime,
    formattedGameTime: formatGameTime(gameTime),
    isPaused,
    gameSpeed,
    togglePause,
    setPaused,
    setGameSpeed: (speed: GameSpeed) => setGameSpeed(speed),
    resetGame,
  }
}

export default useGameLoop
