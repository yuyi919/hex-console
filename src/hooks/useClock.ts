import { useAnimationFrame, useMotionValue } from 'framer-motion'
import { useCallback, useRef } from 'react'
import type { MotionValue } from 'framer-motion'

/** 主时钟输出「基准秒数」t ∈ [0, cycle)。cycle 由声明式时间轴派生。
 *  线性推进，无缓动；speed 决定推进倍率，pause/reset/seek/loop 集中管理。 */
export function useClock(speed: number, playing: boolean, loop: boolean, cycle: number) {
  const t = useMotionValue(0)
  const stopped = useRef(false)
  const cycleRef = useRef(cycle)
  cycleRef.current = cycle

  useAnimationFrame((_, delta) => {
    if (!playing || stopped.current) return
    const c = cycleRef.current
    const step = (delta / 1000) * speed
    let next = t.get() + step
    if (next >= c) {
      if (loop) next %= c
      else {
        next = c
        stopped.current = true
      }
    }
    t.set(next)
  })

  const reset = useCallback(() => {
    stopped.current = false
    t.set(0)
  }, [t])

  const seek = useCallback((p: number) => {
    stopped.current = false
    t.set(Math.min(cycleRef.current, Math.max(0, p)))
  }, [t])

  return { t, reset, seek }
}

export type Clock = { t: MotionValue<number> }
