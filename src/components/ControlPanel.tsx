import type { Config, Timeline, Timing } from '../types'
import { PALETTES, PALETTE_LABELS, PRESETS, TIMING_LABELS } from '../config'

type Props = {
  cfg: Config
  setCfg: React.Dispatch<React.SetStateAction<Config>>
  tl: Timeline
  playing: boolean
  setPlaying: React.Dispatch<React.SetStateAction<boolean>>
  onReset: () => void
}

function Slider({ label, value, min, max, step, unit, onChange }: {
  label: string; value: number; min: number; max: number; step: number; unit?: string
  onChange: (v: number) => void
}) {
  return (
    <label className="ctl">
      <span className="ctl-h"><span>{label}</span><b>{value}{unit ?? ''}</b></span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))} />
    </label>
  )
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="tog" role="switch" aria-checked={value} onClick={() => onChange(!value)}>
      <span>{label}</span><span className={`sw ${value ? 'on' : ''}`} />
    </div>
  )
}

/** 声明式时间轴的分段可视化：入场 / 锁定 / 闪烁 / 离场 / 空档 */
function TimelineBar({ tl }: { tl: Timeline }) {
  const segs = [
    { label: 'ENTRY', from: tl.entryStart0, to: tl.assembledAt, cls: 'tl-entry' },
    { label: 'LOCK', from: tl.assembledAt, to: tl.flashStart, cls: 'tl-lock' },
    { label: 'FLASH', from: tl.flashStart, to: tl.flashEnd, cls: 'tl-flash' },
    { label: 'EXIT', from: tl.exitStart0, to: tl.exitEnd0 + 2 * tl.exitStagger, cls: 'tl-exit' },
    { label: 'IDLE', from: tl.exitEnd0 + 2 * tl.exitStagger, to: tl.cycle, cls: 'tl-idle' },
  ]
  return (
    <div className="tl-bar">
      {segs.map((s) => (
        <span key={s.label} className={s.cls} title={`${s.label} ${(s.to - s.from).toFixed(2)}s`}
          style={{ width: `${((s.to - s.from) / tl.cycle * 100).toFixed(2)}%` }} />
      ))}
    </div>
  )
}

/** 六个阶段时长的调节范围（基准秒） */
const TIMING_RANGE: Record<keyof Timing, { min: number; max: number; step: number }> = {
  approach: { min: 0.1, max: 2, step: 0.01 },
  stagger: { min: 0, max: 0.4, step: 0.01 },
  settle: { min: 0, max: 1.2, step: 0.01 },
  alert: { min: 0.15, max: 4, step: 0.01 },
  disperse: { min: 0.1, max: 2, step: 0.01 },
  idle: { min: 0, max: 1.5, step: 0.01 },
}

export function ControlPanel({ cfg, setCfg, tl, playing, setPlaying, onReset }: Props) {
  const set = <K extends keyof Config>(k: K, v: Config[K]) => setCfg((o) => ({ ...o, [k]: v }))
  const setTiming = (k: keyof Timing, v: number) => setCfg((o) => ({ ...o, timing: { ...o.timing, [k]: v } }))

  return (
    <aside className="side">
      <div className="side-h">
        <h1>控制台 / CONTROL</h1>
        <p>Vite · React · TypeScript · framer-motion</p>
      </div>
      <div className="scroll">
        <div className="grp">
          <div className="grp-t">PRESETS</div>
          <div className="btnrow">
            {Object.entries(PRESETS).map(([name, preset]) => (
              <button key={name} onClick={() => setCfg((o) => ({ ...o, ...preset }))}>{name}</button>
            ))}
          </div>
        </div>

        <div className="grp">
          <div className="grp-t">时间轴 / TIMELINE（声明式时长）</div>
          <TimelineBar tl={tl} />
          <div className="tl-legend">
            <span>ENTRY</span><span>FLASH</span><span>EXIT</span><span>IDLE</span>
          </div>
          {(Object.keys(TIMING_LABELS) as (keyof Timing)[]).map((k) => (
            <Slider key={k} label={TIMING_LABELS[k]} value={cfg.timing[k]}
              min={TIMING_RANGE[k].min} max={TIMING_RANGE[k].max} step={TIMING_RANGE[k].step} unit="s"
              onChange={(v) => setTiming(k, v)} />
          ))}
          <div className="tl-summary">
            入场 {tl.entryStart0.toFixed(2)}–{tl.assembledAt.toFixed(2)} · 闪烁 {tl.flashStart.toFixed(2)}–{tl.flashEnd.toFixed(2)} · 离场 {tl.exitStart0.toFixed(2)}–{tl.exitEnd0.toFixed(2)} · 周期 <b>{tl.cycle.toFixed(2)}s</b>
          </div>
          <Slider label="整体速度（时钟倍率）" value={cfg.speed} min={0.5} max={2.4} step={0.05} unit="×" onChange={(v) => set('speed', v)} />
        </div>

        <div className="grp">
          <div className="grp-t">闪烁 / FLASH</div>
          <Slider label="闪烁周期" value={cfg.flashPeriod} min={0.16} max={0.8} step={0.02} unit="s" onChange={(v) => set('flashPeriod', v)} />
          <Slider label="亮窗占空比" value={cfg.duty} min={10} max={30} step={1} unit="%" onChange={(v) => set('duty', v)} />
          <Slider label="亮态亮度" value={cfg.flashHigh} min={1.05} max={1.9} step={0.01} unit="×" onChange={(v) => set('flashHigh', v)} />
          <Slider label="暗态亮度" value={cfg.flashLow} min={0.35} max={0.95} step={0.01} unit="×" onChange={(v) => set('flashLow', v)} />
        </div>

        <div className="grp">
          <div className="grp-t">空间 / GEOMETRY</div>
          <Slider label="逼近起始缩放" value={cfg.approachScale} min={0.2} max={0.9} step={0.05} onChange={(v) => set('approachScale', v)} />
          <Slider label="入场起始距离" value={cfg.entryRadius} min={80} max={260} step={5} onChange={(v) => set('entryRadius', v)} />
          <Slider label="散开距离" value={cfg.scatterPx} min={50} max={190} step={5} unit="px" onChange={(v) => set('scatterPx', v)} />
        </div>

        <div className="grp">
          <div className="grp-t">外观 / APPEARANCE</div>
          <label className="ctl">
            <span className="ctl-h"><span>成套配色</span></span>
            <select value={cfg.palette} onChange={(e) => set('palette', e.target.value)}>
              {Object.keys(PALETTES).map((k) => <option key={k} value={k}>{PALETTE_LABELS[k]}</option>)}
            </select>
          </label>
          <div className="pal-preview">
            <span title="斜面" style={{ background: (PALETTES[cfg.palette] ?? PALETTES.sci).frame }} />
            <span title="内芯" style={{ background: (PALETTES[cfg.palette] ?? PALETTES.sci).coreHi }} />
            <span title="外框" style={{ background: (PALETTES[cfg.palette] ?? PALETTES.sci).rimLight }} />
            <em>同色系 · 斜边 / 内芯 / 边框</em>
          </div>
          <label className="ctl">
            <span className="ctl-h"><span>告警文本</span></span>
            <input type="text" value={cfg.warning} maxLength={40} onChange={(e) => set('warning', e.target.value)} />
          </label>
          <Toggle label="网格底纹" value={cfg.grid} onChange={(v) => set('grid', v)} />
          <Toggle label="HUD 标注" value={cfg.hud} onChange={(v) => set('hud', v)} />
          <Toggle label="雷达扫掠" value={cfg.sweep} onChange={(v) => set('sweep', v)} />
          <Toggle label="逼近箭头" value={cfg.chevrons} onChange={(v) => set('chevrons', v)} />
          <Toggle label="拼合轮廓" value={cfg.compound} onChange={(v) => set('compound', v)} />
          <Toggle label="高亮柔光" value={cfg.glow} onChange={(v) => set('glow', v)} />
          <Toggle label="循环播放" value={cfg.loop} onChange={(v) => set('loop', v)} />
        </div>

        <div className="grp">
          <div className="grp-t">控制 / PLAYBACK</div>
          <div className="btnrow">
            <button className="main" onClick={() => setPlaying((p) => !p)}>{playing ? '暂停' : '播放'}</button>
            <button onClick={onReset}>重置</button>
          </div>
          <p className="mono-s">各阶段时长可独立声明；闪烁仅在拼合完成到离场前激活，三块相位错开 1/3 周期。</p>
        </div>
      </div>
    </aside>
  )
}
