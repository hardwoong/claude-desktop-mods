export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
export type Usage = { ctx?: number; limits: Limit[] }

declare module 'claude-code' {
  interface PluginState {
    'cat-status': { usage: Shaped<Usage>; tick: Shaped<number> }
  }
}
