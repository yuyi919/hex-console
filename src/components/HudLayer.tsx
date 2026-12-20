import { motion, useTransform } from 'framer-motion'
import type { MotionValue } from 'framer-motion'
import type { Config, Timeline } from '../types'

type Props = {
  t: MotionValue<number>
  cfg: Config
  tl: Timeline
}

/** HUD 全部用 HTML 文本定位，告警条用 div 宽度，光标用透明度方波 —— 无 SVG。 */
export function HudLayer({ t, cfg, tl }: Props) {
  const barScale = useTransform(t, (v) => Math.min(1, v / tl.entryEnd0))
  const barOpacity = useTransform(t, (v) => (v > tl.exitEnd0 - 0.1 ? 0 : 1))
  const alertOpacity = useTransform(t, (v) => {
    if (v < tl.flashStart || v > tl.exitEnd0) return 0.2
    const phase = (v * 6) % 1
    return phase < 0.5 ? 1 : 0.22
  })
  const cursorOpacity = useTransform(t, (v) => ((v * 4) % 1 < 0.5 ? 1 : 0))

  if (!cfg.hud) return null
  return (
    <div className="layer hud-layer" aria-hidden="true">
      <div className="hud-row hud-top-left">
        <motion.div className="hud-alert" style={{ opacity: alertOpacity }}>{cfg.warning}</motion.div>
        <div className="hud-sub">TRI-HEX · AXIAL CONVERGENCE · 120 DEG</div>
      </div>
      <div className="hud-row hud-top-right">
        <motion.div className="hud-alert" style={{ opacity: alertOpacity }}>● ALERT</motion.div>
        <div className="hud-sub">SEQ 03</div>
      </div>
      <motion.div className="alert-bar" style={{ scaleX: barScale, opacity: barOpacity }} />
      <div className="hud-axis hud-axis-1">AX-01</div>
      <div className="hud-axis hud-axis-2">AX-02</div>
      <div className="hud-axis hud-axis-3">AX-03</div>
      <div className="hud-row hud-bottom-left">
        <span>STATUS </span><motion.span style={{ opacity: cursorOpacity }}>■</motion.span><span> LINK ACTIVE</span>
      </div>
      <div className="hud-row hud-bottom-right">LOOP ACTIVE</div>
    </div>
  )
}
