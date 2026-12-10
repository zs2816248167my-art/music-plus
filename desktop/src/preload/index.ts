import { contextBridge, ipcRenderer } from 'electron'
import type { MusicPlusApi } from '../shared/ipcTypes'
const api:MusicPlusApi={
 state:{get:()=>ipcRenderer.invoke('state:get'),set:(key,value)=>ipcRenderer.invoke('state:set',key,value)},
 music:{search:(q,s)=>ipcRenderer.invoke('music:search',q,s),charts:s=>ipcRenderer.invoke('music:charts',s),chartTracks:(s,id)=>ipcRenderer.invoke('music:chartTracks',s,id),playlists:s=>ipcRenderer.invoke('music:playlists',s),playlist:(s,id)=>ipcRenderer.invoke('music:playlist',s,id),lyric:t=>ipcRenderer.invoke('music:lyric',t),resolve:t=>ipcRenderer.invoke('music:resolve',t)},
 playback:{command:a=>ipcRenderer.send('playback:command',a),update:(t,p)=>ipcRenderer.send('playback:update',t,p),onCommand:cb=>{const fn=(_e:any,a:any)=>cb(a);ipcRenderer.on('playback:command',fn);return()=>ipcRenderer.removeListener('playback:command',fn)}},
 dialog:{openAudio:()=>ipcRenderer.invoke('dialog:audio'),openScript:()=>ipcRenderer.invoke('dialog:script')},
 apis:{import:s=>ipcRenderer.invoke('api:import',s),remove:id=>ipcRenderer.invoke('api:remove',id),run:(id,e,d)=>ipcRenderer.invoke('api:run',id,e,d)},
 account:{request:(p,m,d)=>ipcRenderer.invoke('account:request',p,m,d),sync:(snapshot,domains,strategy)=>ipcRenderer.invoke('account:sync',snapshot,domains,strategy)},app:{version:process.env.npm_package_version??'1.2.1'}
}
contextBridge.exposeInMainWorld('musicPlus',api)
