import { useId } from 'react'
import { motion, useTransform } from 'framer-motion'
import type { MotionValue } from 'framer-motion'

/** 拼合几何基准（与 CompoundOutline 的 640 viewBox 同单位）：
 *  正六边形外接圆半径 = 76，边长也 = 76。
 *  三块中心须落在半径 76 的圆上、相隔 120°，才能共用中心顶点并两两共享边。
 *  若拼合半径取 0，三块会全部压在原点重叠。 */
const ASSEMBLE_RADIUS = 76

/** 单个六边形线框 —— 唯一需要 SVG 的复杂几何：
 *  外框 + 内六边形 + 六个梯形面 + 六条连接线 + 顶点。
 *  外层是 HTML div，位移/缩放/明暗由 motion value 直接驱动（线性）。 */
const OUTER = '76,0 38,65.818 -38,65.818 -76,0 -38,-65.818 38,-65.818'
// 边框占半径 1/4：外 76 → 内 57（边宽 19），内芯占 3/4
const INNER = '57,0 28.5,49.363 -28.5,49.363 -57,0 -28.5,-49.363 28.5,-49.363'
const TICK = '45,0 22.5,38.971 -22.5,38.971 -45,0 -22.5,-38.971 22.5,-38.971'
// 内黑外白复合边框：内侧一圈略小的深色描边六边形
const RIM_INNER = '73,0 36.5,63.224 -36.5,63.224 -73,0 -36.5,-63.224 36.5,-63.224'
const FACES = [
  '76,0 38,65.818 28.5,49.363 57,0',
  '38,65.818 -38,65.818 -28.5,49.363 28.5,49.363',
  '-38,65.818 -76,0 -57,0 -28.5,49.363',
  '-76,0 -38,-65.818 -28.5,-49.363 -57,0',
  '-38,-65.818 38,-65.818 28.5,-49.363 -28.5,-49.363',
  '38,-65.818 76,0 57,0 28.5,-49.363',
]
const SPOKES = 'M76 0L57 0M38 65.818L28.5 49.363M-38 65.818L-28.5 49.363M-76 0L-57 0M-38 -65.818L-28.5 -49.363M38 -65.818L28.5 -49.363'

type Props = {
  t: MotionValue<number>
  rotate: number
  entryStart: number
  entryEnd: number
  exitStart: number
  exitEnd: number
  approachScale: number
  /** 入场时相对拼合位额外向外的距离（越大起点越靠外） */
  entryRadius: number
  scatterPx: number
  /** 闪烁激活窗口：三块全部拼合完成 → 开始散开 */
  flashStart: number
  flashStop: number
  flashHigh: number
  flashLow: number
  duty: number
  flashPeriod: number
  flashDelay: number
  glow: boolean
  wireGlow: string
}

export function HexWireframe(p: Props) {
  const rad = (p.rotate * Math.PI) / 180
  const gradId = useId().replace(/:/g, '') // 每个实例唯一，避免渐变 id 冲突

  const tx = useTransform(p.t, (t) => {
    const inP = Math.min(1, Math.max(0, (t - p.entryStart) / (p.entryEnd - p.entryStart)))
    const outP = Math.min(1, Math.max(0, (t - p.exitStart) / (p.exitEnd - p.exitStart)))
    const radial = ASSEMBLE_RADIUS + p.entryRadius * (1 - inP) + p.scatterPx * outP
    return `${((radial / 640) * 100 * Math.cos(rad)).toFixed(3)}%`
  })
  const ty = useTransform(p.t, (t) => {
    const inP = Math.min(1, Math.max(0, (t - p.entryStart) / (p.entryEnd - p.entryStart)))
    const outP = Math.min(1, Math.max(0, (t - p.exitStart) / (p.exitEnd - p.exitStart)))
    const radial = ASSEMBLE_RADIUS + p.entryRadius * (1 - inP) + p.scatterPx * outP
    return `${((radial / 640) * 100 * Math.sin(rad)).toFixed(3)}%`
  })
  const scale = useTransform(p.t, (t) => {
    const inP = Math.min(1, Math.max(0, (t - p.entryStart) / (p.entryEnd - p.entryStart)))
    const outP = Math.min(1, Math.max(0, (t - p.exitStart) / (p.exitEnd - p.exitStart)))
    return p.approachScale + (1 - p.approachScale) * inP + 0.14 * outP
  })
  const opacity = useTransform(p.t, (t) => {
    if (t < p.entryStart) return 0
    const inP = Math.min(1, (t - p.entryStart) / (p.entryEnd - p.entryStart))
    const outP = Math.min(1, Math.max(0, (t - p.exitStart) / (p.exitEnd - p.exitStart)))
    return Math.min(1, inP * 1.6) * (1 - outP)
  })
  // 只在「全部拼合完成 → 开始散开」之间激活；进场与散开阶段完全静止。
  // 相位三块各错开 1/3 周期，保证任意时刻最多一块亮。
  const phaseOn = (t: number) => {
    if (t < p.flashStart || t >= p.flashStop) return false
    const local = t - p.flashStart - p.flashDelay
    const phase = (((local % p.flashPeriod) + p.flashPeriod) % p.flashPeriod) / p.flashPeriod
    return phase < p.duty / 100
  }
  const inWindow = (t: number) => t >= p.flashStart && t < p.flashStop
  // 斜面：静止态保持基础亮度，激活窗口内才明暗交错、真正变亮
  const frameFilter = useTransform(p.t, (t) => {
    let b = 1
    if (inWindow(t)) b = phaseOn(t) ? p.flashHigh : p.flashLow
    return p.glow ? `brightness(${b.toFixed(3)}) drop-shadow(0 0 3px ${p.wireGlow})` : `brightness(${b.toFixed(3)})`
  })
  // 内芯：不参与闪烁，只在亮态微微抬 3%，始终与斜面构成整体
  const coreFilter = useTransform(p.t, (t) => `brightness(${phaseOn(t) ? 1.03 : 1})`)

  return (
    <motion.div
      className="hex-slot"
      style={{
        x: tx,
        y: ty,
        scale,
        opacity,
        rotate: p.rotate,
      }}
    >
      <svg className="hex-wire" viewBox="-100 -100 200 200" aria-hidden="true">
        <defs>
          {/* 淡蓝紫内芯：上浅下深的线性渐变 */}
          <linearGradient id={`core-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--core-hi)" />
            <stop offset="100%" stopColor="var(--core-lo)" />
          </linearGradient>
        </defs>
        {/* 深蓝立体斜面 + 复合边框 + 连接线：强闪组（顶点装饰已移除，保留凌厉轮廓） */}
        <motion.g className="hex-frame" style={{ filter: frameFilter }}>
          <g className="hex-faces">
            {FACES.map((points, i) => <polygon key={i} className={`face face-${i + 1}`} points={points} />)}
          </g>
          {/* 内黑外白复合边框：深色描边在内、白色描边在外 */}
          <polygon className="hex-rim-dark" points={RIM_INNER} />
          <polygon className="hex-edge" points={OUTER} />
          <path className="hex-spokes" d={SPOKES} />
        </motion.g>
        {/* 淡蓝紫内芯 + 顶部高光：微闪组 */}
        <motion.g className="hex-core" style={{ filter: coreFilter }}>
          <polygon className="hex-inner" points={INNER} fill={`url(#core-${gradId})`} />
          <polygon className="hex-tick" points={TICK} />
        </motion.g>
      </svg>
    </motion.div>
  )
}
