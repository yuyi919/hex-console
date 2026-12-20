import { motion, useTransform } from 'framer-motion'
import type { MotionValue } from 'framer-motion'
import type { Timeline } from '../types'

/** 拼合轮廓：12 点复合多边形，是唯一需要 SVG 的第二个复杂图形。 */
const COMPOUND = '152,0 114,65.818 38,65.818 0,131.636 -76,131.636 -114,65.818 -76,0 -114,-65.818 -76,-131.636 0,-131.636 38,-65.818 114,-65.818'

type Props = { t: MotionValue<number>; enabled: boolean; tl: Timeline }

export function CompoundOutline({ t, enabled, tl }: Props) {
  const opacity = useTransform(t, (v) => {
    if (!enabled) return 0
    const fadeIn = Math.min(0.12, tl.flashStart - tl.entryEnd0)
    if (v < tl.entryEnd0 - fadeIn || v > tl.exitEnd0) return 0
    if (v < tl.entryEnd0) return ((v - (tl.entryEnd0 - fadeIn)) / fadeIn) * 0.55
    if (v > tl.flashEnd) return Math.max(0, 0.55 * (1 - (v - tl.flashEnd) / (tl.exitEnd0 - tl.flashEnd)))
    return 0.55
  })
  if (!enabled) return null
  return (
    <motion.svg className="layer compound-layer" viewBox="-320 -320 640 640" style={{ opacity }} aria-hidden="true">
      {/* 轮廓原始尖顶在 0/120/240，整体旋转 90° 后为 90/210/330（上2下1） */}
      <polygon points={COMPOUND} transform="rotate(90)" />
    </motion.svg>
  )
}
