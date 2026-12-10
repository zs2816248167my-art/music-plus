import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'

export type Store = { userList: any[]; lists: Record<string, any[]>; playlistCovers: Record<string,string>; recentTracks: any[]; listeningDays: string[]; playProgress: any; dislikeList: string[]; searchHistory: string[]; userApis: any[]; selectedApiId: string|null; setting: Record<string,unknown>; theme: string; fontSize: number; accountSession: any; accountSyncState: any }
const defaults = (): Store => ({ userList: [{id:'default',name:'默认列表'},{id:'love',name:'我的收藏'},{id:'temp',name:'临时列表'}], lists: { default:[], love:[], temp:[] }, playlistCovers:{}, recentTracks:[], listeningDays:[], playProgress:null, dislikeList:[], searchHistory:[], userApis:[], selectedApiId:null, setting:{minimizeToTray:true,playMode:'list'}, theme:'midnight', fontSize:16, accountSession:null, accountSyncState:{enabled:true,strategy:'merge',domains:['playlists','recentTracks','preferences','userApis','settings'],status:'idle',lastSyncAt:null,versions:{}} })
export class JsonStorage {
  readonly filePath: string
  private data: Store
  constructor(directory = app.getPath('userData')) { mkdirSync(directory,{recursive:true}); this.filePath=join(directory,'music-plus.json'); this.data={...defaults(),...this.read()} }
  private read(): Partial<Store> { try { return existsSync(this.filePath) ? JSON.parse(readFileSync(this.filePath,'utf8')) : {} } catch { return {} } }
  get(): Store { return structuredClone(this.data) }
  set(key: keyof Store, value: unknown): Store { (this.data as any)[key]=value; this.flush(); return this.get() }
  patch(values: Partial<Store>): Store { this.data={...this.data,...values}; this.flush(); return this.get() }
  private flush(): void { const tmp=`${this.filePath}.tmp`; writeFileSync(tmp,JSON.stringify(this.data,null,2),'utf8'); renameSync(tmp,this.filePath) }
}
