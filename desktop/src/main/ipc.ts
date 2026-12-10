import { app, dialog, ipcMain } from 'electron'
import { readFile } from 'node:fs/promises'
import type { BrowserWindow } from 'electron'
import { search, charts, chartTracks, playlists, playlist, lyric, resolve } from './musicService'
import { metadata, runScript } from './userApiSandbox'
import { AccountSync } from './accountSync'
import { JsonStorage } from './storage'
import type { Track } from '../shared/ipcTypes'
import type { AudioProxy } from './audioProxy'

export function registerIpc(store:JsonStorage,sync:AccountSync,proxy:AudioProxy,getWindow:()=>BrowserWindow|null) {
  const handle=(channel:string,fn:(...args:any[])=>any)=>ipcMain.handle(channel,(_e,...args)=>fn(...args))
  handle('state:get',()=>store.get()); handle('state:set',(k,v)=>{const r=store.set(k,v);sync.schedule();return r})
  handle('music:search',search);handle('music:charts',charts);handle('music:chartTracks',chartTracks);handle('music:playlists',playlists);handle('music:playlist',playlist);handle('music:lyric',lyric);handle('music:resolve',async(t:Track)=>proxy.wrap(await resolve(t)))
  handle('dialog:audio',async()=>{const r=await dialog.showOpenDialog({properties:['openFile'],filters:[{name:'音频文件',extensions:['mp3','flac','wav','m4a','aac','ogg']} ]});return r.canceled?null:r.filePaths[0]})
  handle('dialog:script',async()=>{const r=await dialog.showOpenDialog({properties:['openFile'],filters:[{name:'JavaScript 音源',extensions:['js']}]});return r.canceled?null:readFile(r.filePaths[0],'utf8')})
  handle('api:import',(script:string)=>{const api=metadata(script);store.set('userApis',[...store.get().userApis,api]);sync.schedule();return api})
  handle('api:remove',(id:string)=>store.set('userApis',store.get().userApis.filter(x=>x.id!==id)))
  handle('api:run',async(id:string,event:string,data:unknown)=>{const api=store.get().userApis.find(x=>x.id===id);if(!api)throw new Error('音源不存在');return runScript(api.script,event,data)})
  handle('account:request',(path:string,method?:string,data?:unknown)=>sync.request(path,method,data))
  handle('account:sync',(snapshot:any,domains:any,strategy:any)=>sync.sync(domains,strategy))
  ipcMain.on('playback:update',(_e,track:Track|null,playing:boolean)=>{const w=getWindow();w?.setTitle(track?`${playing?'▶':'Ⅱ'} ${track.name} — MUSIC++`:'MUSIC++')})
  ipcMain.on('playback:command',(_e,action)=>getWindow()?.webContents.send('playback:command',action))
  handle('app:version',()=>app.getVersion())
}
