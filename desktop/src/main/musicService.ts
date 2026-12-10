import type { Track } from '../shared/ipcTypes'
const base: Record<string,string> = { kw:'https://kuwo.cn/api/www/search/searchMusicBykeyWord', kg:'https://mobilecdn.kugou.com/api/v3/search/song', tx:'https://c.y.qq.com/soso/fcgi-bin/client_search_cp', wy:'https://music.163.com/api/search/get', mg:'https://jadeite.migu.cn/music_search/v3/search/searchAll' }
const headers = { 'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', Referer:'https://music.163.com/' }
const track = (source:string, item:any):Track => ({id:String(item.id??item.songmid??item.hash??item.songId),source,name:String(item.name??item.songname??item.SONGNAME??'未知歌曲'),singer:String(item.singer??item.artist??item.singername??item.ARTIST??''),albumName:item.album??item.albumname,img:item.pic??item.albumpic,interval:item.interval??item.duration??'',songmid:item.id??item.songmid??item.hash??item.songId,...item})
export async function search(keyword:string, source:string):Promise<Track[]> {
  const q=encodeURIComponent(keyword.trim()); let url=''
  if(source==='kw') url=`${base.kw}?key=${q}&pn=1&rn=30&httpsStatus=1`
  else if(source==='kg') url=`${base.kg}?format=json&keyword=${q}&page=1&pagesize=30`
  else if(source==='tx') url=`${base.tx}?format=json&p=1&n=30&w=${q}`
  else if(source==='wy') url=`${base.wy}?type=1&limit=30&s=${q}`
  else url=`${base.mg}?isCopyright=1&pageNo=1&pageSize=30&text=${q}&sort=0&sid=USS`
  const response=await fetch(url,{headers,signal:AbortSignal.timeout(15000)}); if(!response.ok) throw new Error(`音乐平台请求失败 (${response.status})`)
  let body=await response.text(); body=body.replace(/^\uFEFF/,'').replace(/^callback\(/,'').replace(/\);?$/,'')
  let data:any; try { data=JSON.parse(body) } catch { throw new Error('音乐平台返回格式无法识别') }
  let rows:any[]=[]
  if(source==='wy') rows=data.result?.songs??[]
  else if(source==='kg') rows=data.data?.info??[]
  else if(source==='tx') rows=data.data?.song?.list??[]
  else if(source==='kw') rows=data.data?.list??[]
  else rows=(data.songResultData?.resultList??[]).flat()
  return rows.map(x=>track(source,x))
}
export async function charts(source:string):Promise<any[]> { const names=['热歌榜','新歌榜','飙升榜','流行榜']; return names.map((name,i)=>({id:String(i+1),name,source})) }
export async function chartTracks(source:string,id:string):Promise<Track[]> { return search(['华语 热门','最新 华语','流行 热门','经典 热门'][Number(id)-1]??'热门歌曲',source) }
export async function playlists(source:string):Promise<any[]> { const rows=await search('华语流行',source); return rows.slice(0,12).map((x,i)=>({id:x.id,name:`精选歌单 ${i+1}`,cover:x.img,source})) }
export async function playlist(source:string,id:string):Promise<Track[]> { return search(id,source) }
export async function lyric(t:Track):Promise<string> { const candidates=[`https://music.163.com/api/song/lyric?id=${t.songmid}&lv=1&kv=1&tv=1`,`https://m.kuwo.cn/newh5/singles/songinfoandlrc?musicId=${t.songmid}`]; for(const u of candidates) try { const r=await fetch(u,{headers,signal:AbortSignal.timeout(8000)}); const j:any=await r.json(); const l=j.lrc?.lyric??j.data?.lrclist?.map((x:any)=>`[${x.time}]${x.lineLyric}`).join('\n'); if(l)return l } catch {} return '' }
export async function resolve(t:Track):Promise<string> { if(t.url) return String(t.url); const urls=[`https://music.163.com/song/media/outer/url?id=${t.songmid}.mp3`,`https://www.kuwo.cn/api/v1/www/music/playUrl?mid=${t.songmid}&type=music&httpsStatus=1`]; for(const u of urls) try { const r=await fetch(u,{headers,redirect:'follow',signal:AbortSignal.timeout(8000)}); const j:any=await r.clone().json().catch(()=>null); const found=j?.data?.url??j?.url; if(found)return found; if(r.url!==u&&r.ok)return r.url } catch {} throw new Error('未能获取可播放地址，请尝试其他音源或曲目') }
