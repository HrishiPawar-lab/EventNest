import type { CSSProperties, HTMLAttributes } from 'react'

export type GrainientType = 'linear' | 'radial'

export interface GrainientProps extends Omit<HTMLAttributes<HTMLDivElement>, 'style'> {
  colors?: string[]
  type?: GrainientType
  angle?: number
  bands?: number
  speed?: number
  flow?: number
  scale?: number
  softness?: number
  silk?: number
  grainAmount?: number
  grainSize?: number
  grainAnimated?: boolean
  contrast?: number
  saturation?: number
  variation?: number
  interactive?: boolean
  stir?: number
  clickSwirl?: boolean
  intro?: boolean
  lightMode?: boolean
  dpr?: number
  style?: CSSProperties
}

export type Settings = {
  colors: string[]
  type: number
  angle: number
  bands: number
  speed: number
  flow: number
  scale: number
  softness: number
  silk: number
  grainAmount: number
  grainSize: number
  grainAnimated: boolean
  contrast: number
  saturation: number
  variation: number
  interactive: boolean
  stir: number
  clickSwirl: boolean
  intro: boolean
  lightMode: boolean
  dpr?: number
}

export type Sample = {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  grow: number
  done: boolean
}

export type Spin = { x: number; y: number; age: number; direction: number }

export type Program = {
  program: WebGLProgram
  uniforms: Record<string, WebGLUniformLocation | null>
}

export const MAX_COLORS = 8
export const MAX_STIRS = 24
export const MAX_TWIRLS = 4
export const STIR_LIFE = 1.3
export const STIR_STEP = 0.06
export const TWIRL_LIFE = 2.6
export const INTRO_SECONDS = 1.6
export const DEFAULT_COLORS = ['#120f17', '#2a0f0a', '#9a3412', '#f97316', '#fed7aa']
export const TYPES: Record<string, number> = { linear: 0, radial: 1 }
export const LIFT = 0.2
