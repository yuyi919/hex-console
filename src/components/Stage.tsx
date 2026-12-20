import { useMotionValueEvent } from 'framer-motion'
import { useState } from 'react'
import { PALETTES, FRAME_TONES } from '../config'
import type { Config, Timeline } from '../types'
import { HexWireframe } from './HexWireframe'
import { CompoundOutline } from './CompoundOutline'
import { GridLayer, SweepLayer, Reticle, ChevronLayer } from './AmbientLayers'
import { HudLayer } from './HudLayer'
import type { MotionValue } from 'framer-motion'

type Props = {
  t: MotionValue<number>
  cfg: Config
  tl: Timeline
}

export function Stage({ t, cfg, tl }: Props) {
  const [elapsed, setElapsed] = useState(0)
  useMotionValueEvent(t, 'change', (v) => setElapsed(v))

  const pal = PALETTES[cfg.palette] ?? PALETTES.sci
  const wireGlow = `rgba(${pal.glow}, 0.55)`
  const style = {
    '--bg': pal.bg,
    '--grid': pal.grid,
    '--ink': pal.ink,
    '--warn': pal.warn,
    // 斜面六个面由 frame 派生；内芯渐变端点、复合边框、线色都来自同一套色板
    ...Object.fromEntries(FRAME_TONES.map((tone, i) => [`--frame${i + 1}`, shadeRgb(pal.frame, tone)])),
    '--core-hi': pal.coreHi,
    '--core-lo': pal.coreLo,
    '--rim-dark': pal.rimDark,
    '--rim-light': pal.rimLight,
    '--edge': pal.edge,
  } as React.CSSProperties

  const phase = elapsed < tl.assembledAt ? 'APPROACH'
    : elapsed < tl.flashStart ? 'LOCKED'
    : elapsed < tl.flashEnd ? 'ALERT FLASH'
    : 'DISPERSE'
  const progress = Math.min(1, elapsed / tl.cycle)

  // 上2下1：两块中心在左上/右上，一块在正下，对应外尖顶同样两上一下
  const hexes = [90, 210, 330].map((rot, i) => ({
    rot,
    entryStart: tl.entryStart0 + i * cfg.timing.stagger,
    entryEnd: tl.entryEnd0 + i * cfg.timing.stagger,
    exitStart: tl.exitStart0 + i * tl.exitStagger,
    exitEnd: tl.exitEnd0 + i * tl.exitStagger,
    flashDelay: (i * cfg.flashPeriod) / 3,
  }))

  return (
    <section className="stage" style={style}>
      <div className="stage-head">
        <span>TRI-HEX / PROXIMITY SIMULATOR</span>
        <span>PHASE <b>{phase}</b></span>
      </div>

      <div className="viewport">
        <GridLayer enabled={cfg.grid} />
        <div className="vignette" aria-hidden="true" />

        {/* 只有几何特效需要严格 1:1，收进内切正方形；HUD 与平铺网格留在矩形 viewport */}
        <div className="fx-stage">
          <div className="rings" aria-hidden="true">
            <span className="ring ring-a" /><span className="ring ring-b" />
            <i className="tick tick-n" /><i className="tick tick-s" /><i className="tick tick-w" /><i className="tick tick-e" />
          </div>
          <SweepLayer t={t} enabled={cfg.sweep} cycle={tl.cycle} />
          <ChevronLayer t={t} enabled={cfg.chevrons} />
          <CompoundOutline t={t} enabled={cfg.compound} tl={tl} />
          <div className="hex-center">
            {hexes.map((h, i) => (
              <HexWireframe
                key={i}
                t={t}
                rotate={h.rot}
                entryStart={h.entryStart}
                entryEnd={h.entryEnd}
                exitStart={h.exitStart}
                exitEnd={h.exitEnd}
                approachScale={cfg.approachScale}
                entryRadius={cfg.entryRadius}
                scatterPx={cfg.scatterPx}
                flashStart={tl.flashStart}
                flashStop={tl.flashEnd}
                flashHigh={cfg.flashHigh}
                flashLow={cfg.flashLow}
                duty={cfg.duty}
                flashPeriod={cfg.flashPeriod}
                flashDelay={h.flashDelay}
                glow={cfg.glow}
                wireGlow={wireGlow}
              />
            ))}
          </div>
          <Reticle />
        </div>

        <HudLayer t={t} cfg={cfg} tl={tl} />
      </div>

      <div className="stage-foot">
        <div className="track"><i style={{ width: `${(progress * 100).toFixed(2)}%` }} /></div>
        <div className="meta">
          <span>T+{elapsed.toFixed(2)}s / {tl.cycle.toFixed(2)}s</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
      </div>
    </section>
  )
}

/** 对 rgb() 实色再做一次明暗微调（用于六个斜面的受光差）。 */
function shadeRgb(color: string, amt: number): string {
  const m = color.match(/\d+/g)
  if (!m) return color
  const mix = (v: number) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))
  return `rgb(${mix(+m[0])}, ${mix(+m[1])}, ${mix(+m[2])})`
}
