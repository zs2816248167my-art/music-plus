import { app, BrowserWindow, globalShortcut, Menu, nativeImage, Tray } from 'electron'
import { join } from 'node:path'
import { JsonStorage } from './storage'
import { AccountSync } from './accountSync'
import { registerIpc } from './ipc'
import { AudioProxy } from './audioProxy'

let window:BrowserWindow|null=null;let tray:Tray|null=null;let quitting=false
const store=new JsonStorage();const sync=new AccountSync(store);const proxy=new AudioProxy()
function show(){if(!window)return;window.show();window.focus()}
function createWindow(){window=new BrowserWindow({width:1240,height:780,minWidth:980,minHeight:640,backgroundColor:'#101116',title:'MUSIC++',webPreferences:{preload:join(__dirname,'../preload/index.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}}); if(process.env.VITE_DEV_SERVER_URL)void window.loadURL(process.env.VITE_DEV_SERVER_URL);else void window.loadFile(join(__dirname,'../../../renderer/index.html')); window.on('close',e=>{if(!quitting&&(store.get().setting as any).minimizeToTray){e.preventDefault();window?.hide()}});window.on('closed',()=>window=null)}
function createTray(){tray=new Tray(nativeImage.createEmpty());tray.setToolTip('MUSIC++');tray.setContextMenu(Menu.buildFromTemplate([{label:'显示 / 隐藏',click:()=>window?.isVisible()?window.hide():show()},{label:'播放 / 暂停',click:()=>window?.webContents.send('playback:command','toggle')},{label:'上一首',click:()=>window?.webContents.send('playback:command','previous')},{label:'下一首',click:()=>window?.webContents.send('playback:command','next')},{type:'separator'},{label:'退出',click:()=>{quitting=true;app.quit()}}]));tray.on('double-click',show)}
const gotLock=app.requestSingleInstanceLock();if(!gotLock)app.quit();else{app.on('second-instance',show);app.whenReady().then(async()=>{await proxy.start();registerIpc(store,sync,proxy,()=>window);createWindow();createTray();for(const [key,action] of [['MediaPlayPause','toggle'],['MediaNextTrack','next'],['MediaPreviousTrack','previous']] as const)globalShortcut.register(key,()=>window?.webContents.send('playback:command',action))});app.on('before-quit',()=>{quitting=true;globalShortcut.unregisterAll();proxy.close()});app.on('activate',()=>{if(!window)createWindow();else show()});app.on('window-all-closed',()=>{if(process.platform!=='darwin'&&quitting)app.quit()})}
