import type { Viewer } from 'cesium'

export type DemoControl =
  | { type: 'button'; label: string; run: () => void | Promise<void> }
  | { type: 'switch'; label: string; value: () => boolean; change: (value: boolean) => void }
  | {
      type: 'range'
      label: string
      min: number
      max: number
      step: number
      value: () => number
      change: (value: number) => void | Promise<void>
    }
  | {
      type: 'select'
      label: string
      options: readonly { value: string; label: string }[]
      value: () => string
      change: (value: string) => void
    }
  | { type: 'file'; label: string; accept: string; change: (file: File) => void | Promise<void> }
  | {
      type: 'chart'
      label: string
      xUnit: string
      yUnit: string
      points: () => readonly { x: number; y: number | undefined }[]
    }

export interface DemoContext {
  viewer: Viewer
  signal: AbortSignal
  own: (resource: { destroy: () => void }) => void
  report: (value: string) => void
}

export type StartDemo = (context: DemoContext) => DemoControl[] | Promise<DemoControl[]>
