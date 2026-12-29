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
  | 'celebrate'

export type Scene = { kind: SceneKind; say: string; nonce: number }

export type Region =
  | 'world'
  | 'south-asia'
  | 'southeast-asia'
  | 'east-asia'
  | 'middle-east'
  | 'africa'
  | 'europe'
  | 'nordic'
  | 'russia'
  | 'north-america'
  | 'latin-america'
  | 'south-america'
  | 'oceania'

/** What the person chose: where they are, and whether the room dresses up. */
export type Festive = { region: Region | 'auto'; isOn: boolean }

/** How the pet is shown: its room's size, and the room, only a button to bring it back, or nothing. */
export type Size = 'small' | 'medium' | 'large'
export type View = { size: Size; shown: 'room' | 'button' | 'nothing' }

declare module 'claude-code' {
  interface PluginState {
    'prompt-pet': {
      pet: Pet
      scene: Scene
      tool: string
      view: View
      festive: Festive
      /** A festival picked by hand for this session, or '' to follow the calendar. */
      preview: string
      isPicking: boolean
    }
  }
}
