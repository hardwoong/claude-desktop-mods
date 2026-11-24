declare module 'claude-code' {
  interface PluginState {
    'memo-pane': {
      offset: Shaped<number>
      reloads: Shaped<number>
      root: Shaped<string>
      editing: Shaped<boolean>
    }
  }
}
