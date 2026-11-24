export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
export type Usage = { ctx?: number; limits: Limit[] }
export type CatSize = 'normal' | 'big' | 'off'
export type CatMode = 'classic' | 'home'
export type Pace = 'trot' | 'run' | 'sprint'

declare module 'claude-code' {
  interface PluginState {
    'cat-status': {
      usage: Shaped<Usage>
      tick: Shaped<number>
      size: Shaped<CatSize>
      pace: Shaped<Pace>
      mode: Shaped<CatMode>
    }
  }
}
