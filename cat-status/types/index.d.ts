export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
export type Usage = { ctx?: number; limits: Limit[] }
export type CatSize = 'normal' | 'big' | 'off'
export type CatMode = 'classic' | 'home'
export type Pace = 'trot' | 'run' | 'sprint'
export type Coat = 'cheese' | 'tabby' | 'tuxedo' | 'black' | 'white' | 'calico'
// 마지막으로 끝난 턴: 언제(ms)와, 답을 마쳐서 쥐를 잡았는지(멈추거나 오류로 끝났으면 놓친다)
export type Catch = { at: number; ok: boolean }

declare module 'claude-code' {
  interface PluginState {
    'cat-status': {
      usage: Shaped<Usage>
      tick: Shaped<number>
      size: Shaped<CatSize>
      pace: Shaped<Pace>
      mode: Shaped<CatMode>
      coat: Shaped<Coat>
      caught: Shaped<Catch>
    }
  }
}
