import { useMemo, useState } from 'react'
import { DEFAULT_CONFIG, deriveTiming } from './config'
import { useClock } from './hooks/useClock'
import { Stage } from './components/Stage'
import { ControlPanel } from './components/ControlPanel'
import type { Config } from './types'
import './index.css'

export default function App() {
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG)
  const [playing, setPlaying] = useState(true)

  // 声明式时长 → 唯一一份派生时间轴，供时钟、舞台、HUD、控制台共用
  const tl = useMemo(() => deriveTiming(cfg.timing), [cfg.timing])
  const { t, reset } = useClock(cfg.speed, playing, cfg.loop, tl.cycle)

  return (
    <div className="app">
      <Stage t={t} cfg={cfg} tl={tl} />
      <ControlPanel
        cfg={cfg}
        setCfg={setCfg}
        tl={tl}
        playing={playing}
        setPlaying={setPlaying}
        onReset={() => { reset(); setPlaying(true) }}
      />
    </div>
  )
}
