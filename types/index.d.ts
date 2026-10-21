export type Pet = {
  name: string
  happiness: number
  fullness: number
  energy: number
  xp: number
  isAsleep: boolean
  lastSeen: number
}

export type SceneKind =
  | 'idle'
  | 'pet'
  | 'feed'
  | 'refuse'
  | 'play'
  | 'tired'
  | 'dance'
  | 'sleep'
  | 'wake'
  | 'cheer'

export type Scene = { kind: SceneKind; say: string; nonce: number }

declare module 'claude-code' {
  interface PluginState {
    'prompt-pet': {
      pet: Pet
      scene: Scene
      tool: string
      isHidden: boolean
    }
  }
}
