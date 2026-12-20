import { motion, useTransform } from 'framer-motion'
import type { MotionValue } from 'framer-motion'

/** 背景网格 —— 纯 CSS，不含 SVG。 */
export function GridLayer({ enabled }: { enabled: boolean }) {
  if (!enabled) return null
  return <div className="layer grid-layer" aria-hidden="true" />
}

/** 雷达扫掠 —— CSS 扇形 + motion 线性旋转，不做缓动。 */
export function SweepLayer({ t, enabled, cycle }: { t: MotionValue<number>; enabled: boolean; cycle: number }) {
  // 一个主时钟周期匀速转满一圈
  const rotate = useTransform(t, (v) => ((v / cycle) * 360) % 360)
  if (!enabled) return null
  return (
    <div className="layer sweep-wrap" aria-hidden="true">
      <motion.div className="sweep-arc" style={{ rotate }} />
    </div>
  )
}

/** 中心准星 —— 三个 HTML 元素组成，无需 SVG。 */
export function Reticle() {
  return (
    <div className="layer reticle" aria-hidden="true">
      <span className="reticle-h" />
      <span className="reticle-v" />
      <span className="reticle-dot" />
    </div>
  )
}

/** 逼近箭头 —— 六个 HTML 三角，沿三轴线性推进；纯 CSS 边框成形。 */
export function ChevronLayer({ t, enabled }: { t: MotionValue<number>; enabled: boolean }) {
  const offset = useTransform(t, (v) => {
    const phase = (v % 0.42) / 0.42
    return `${(83.6 - 11.7 * phase).toFixed(3)}%`
  })
  if (!enabled) return null
  return (
    <div className="layer chev-layer" aria-hidden="true">
      {[90, 210, 330].map((deg) => (
        <div key={deg} className="chev-axis" style={{ transform: `rotate(${deg}deg)` }}>
          <motion.span className="chev" style={{ left: offset }} />
          <motion.span className="chev chev-lag" style={{ left: offset }} />
        </div>
      ))}
    </div>
  )
}
