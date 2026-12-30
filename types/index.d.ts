export type Pet = {
  name: string
  happiness: number
  fullness: number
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

/** The conversation's context window: the share of it in use, 0 to 100, and whether it is being compacted now. */
export type Context = { used: number; isCompacting: boolean }

declare module 'claude-code' {
  interface PluginState {
    'prompt-pet': {
      pet: Pet
      scene: Scene
      tool: string
      view: View
      context: Context
      festive: Festive
      /** A festival picked by hand for this session, or '' to follow the calendar. */
      preview: string
      isPicking: boolean
    }
  }
}
