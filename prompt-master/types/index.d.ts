export type Status = 'idle' | 'busy' | 'error'

declare module 'claude-code' {
  interface PluginState {
    'prompt-master': { auto: boolean; status: Status; note: string }
  }
}
