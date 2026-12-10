import type { SyncConflictStrategy, SyncDomain, SyncSnapshot } from '../../../shared/sync/types'

export type Track = { id: string; songmid?: string | number; source: string; name: string; singer: string; albumName?: string; img?: string; interval?: string; url?: string; lrc?: string; [key: string]: unknown }
export type DesktopState = Record<string, any>
export interface MusicPlusApi {
  state: { get(): Promise<DesktopState>; set(key: string, value: unknown): Promise<DesktopState> }
  music: { search(keyword: string, source: string): Promise<Track[]>; charts(source: string): Promise<any[]>; chartTracks(source: string, id: string): Promise<Track[]>; playlists(source: string): Promise<any[]>; playlist(source: string, id: string): Promise<Track[]>; lyric(track: Track): Promise<string>; resolve(track: Track): Promise<string> }
  playback: { command(action: 'toggle'|'next'|'previous'): void; update(track: Track|null, playing: boolean): void; onCommand(callback: (action: 'toggle'|'next'|'previous'|'quit') => void): () => void }
  dialog: { openAudio(): Promise<string|null>; openScript(): Promise<string|null> }
  apis: { import(script: string): Promise<any>; remove(id: string): Promise<void>; run(id: string, event: string, data: unknown): Promise<unknown> }
  account: { request(path: string, method?: string, data?: unknown): Promise<any>; sync(snapshot: SyncSnapshot, domains: SyncDomain[], strategy: SyncConflictStrategy): Promise<any> }
  app: { version: string }
}
declare global { interface Window { musicPlus: MusicPlusApi } }
