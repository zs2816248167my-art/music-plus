import { createServer, type Server } from 'node:http'
import { Readable } from 'node:stream'

export class AudioProxy {
  private server:Server
  private origin=''
  constructor(){this.server=createServer(async(req,res)=>{try{const incoming=new URL(req.url??'/',`http://${req.headers.host}`);if(incoming.pathname!=='/audio'){res.writeHead(404).end();return}const target=incoming.searchParams.get('url');if(!target||!/^https?:\/\//i.test(target)){res.writeHead(400).end();return}const host=new URL(target).hostname;const referer=/kuwo|kwcdn/.test(host)?'https://www.kuwo.cn/':/kugou|kgimg/.test(host)?'https://www.kugou.com/':/qq\.com|gtimg/.test(host)?'https://y.qq.com/':/migu/.test(host)?'https://music.migu.cn/':'https://music.163.com/';const headers:Record<string,string>={'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36',referer};if(req.headers.range)headers.range=req.headers.range;const upstream=await fetch(target,{headers,redirect:'follow',signal:AbortSignal.timeout(30000)});res.writeHead(upstream.status,{'content-type':upstream.headers.get('content-type')??'audio/mpeg','accept-ranges':upstream.headers.get('accept-ranges')??'bytes',...(upstream.headers.get('content-length')?{'content-length':upstream.headers.get('content-length')!}:{}),...(upstream.headers.get('content-range')?{'content-range':upstream.headers.get('content-range')!}:{})});if(upstream.body)Readable.fromWeb(upstream.body as any).pipe(res);else res.end()}catch{if(!res.headersSent)res.writeHead(502);res.end()}})}
  async start():Promise<void>{await new Promise<void>(resolve=>this.server.listen(0,'127.0.0.1',resolve));const address=this.server.address();if(address&&typeof address!=='string')this.origin=`http://127.0.0.1:${address.port}`}
  wrap(url:string):string{return url.startsWith('file:')?url:`${this.origin}/audio?url=${encodeURIComponent(url)}`}
  close():void{this.server.close()}
}
