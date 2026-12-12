export type PlaylistImportSource = 'wy' | 'tx'

interface PlatformUrl {
  source: PlaylistImportSource
  host: string
  path: string
  query: string
  fragment: string
  standardPort: boolean
}

const INPUT_ERROR = '请输入歌单分享链接或歌单 ID'
const PLATFORM_ERROR = '请使用网易云音乐或 QQ 音乐的歌单分享链接'
const UNRECOGNIZED = '无法识别歌单，请检查分享链接或输入歌单 ID'
const SHORT_LINK_ERROR = '无法解析歌单短链接，请检查网络，或粘贴展开后的歌单链接'

const DIGITS = /^\d+$/
const COPY_URL = /(?:^|[^a-z\d+.-])((?:https?:|[a-z][a-z\d+.-]*:\/\/)[^\s<>"'`()[\]{}，。；、！？：（）【】「」『』《》“”‘’…]*)/i
// RN 0.73 的 URL 不提供 hostname、pathname、hash 等 getter，仅拆分这里需要的 HTTP(S) 链接。
const HTTP_URL = /^(https?):\/\/([a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*)\.?(?::(\d{1,5}))?(\/[^?#]*)?(?:\?([^#]*))?(?:#(.*))?$/i
const WY_PLAYLIST_PATH = /^\/(?:(?:g\/)?m\/)?playlist(?:\/(\d+)(?:\/\d+(?:\/[\w-]+)?)?)?\/?$/i
const TX_PLAYLIST_PATH = /^\/(?:n\/(?:yqq|ryqq(?:_v2)?)\/)?(?:playlist|playsquare|songlist)(?:\/(\d+))?(?:\.html)?\/?$/i
const TX_QUERY_PATH = /^\/(?:n2\/m\/share\/details\/taoge\.html|n\/m\/detail\/taoge\/index\.html|w\/taoge\.html|qzone\/fcg-bin\/fcg_ucc_getcdinfo_byids_cp\.fcg)\/?$/i
const SONG_OR_ALBUM = /\/(?:song(?:detail)?|playsong|album(?:detail)?)(?:[/.]|$)/i

function isDomain(host: string, domain: string) {
  return host === domain || host.endsWith(`.${domain}`)
}

function isWyShortHost(host: string) {
  return isDomain(host, '163cn.tv') || isDomain(host, '163cn.com')
}

function parsePlatformUrl(url: string): PlatformUrl {
  // eslint-disable-next-line no-control-regex -- 不接受原生网络层可能忽略或规范化的字符。
  const match = /[\\\s\u0000-\u001f\u007f]/.test(url) ? null : HTTP_URL.exec(url)
  if (!match) throw new Error(PLATFORM_ERROR)
  const [, scheme, hostname, port, path = '/', query = '', fragment = ''] = match
  const host = hostname.toLowerCase()
  const source = isDomain(host, 'music.163.com') || isWyShortHost(host) ? 'wy' : isDomain(host, 'y.qq.com') ? 'tx' : null
  if (!source || (port != null && (Number(port) === 0 || Number(port) > 65535))) throw new Error(PLATFORM_ERROR)
  const standardPort = port == null || Number(port) === (scheme.toLowerCase() === 'https' ? 443 : 80)
  return { source, host, path, query, fragment, standardPort }
}

function queryId(source: PlaylistImportSource, query: string) {
  for (const part of query.split('&')) {
    const equals = part.indexOf('=')
    if (equals < 0) continue
    try {
      const key = decodeURIComponent(part.slice(0, equals)).toLowerCase()
      if (key !== 'id' && key !== 'playlistid' && key !== 'listid' && !(source === 'tx' && key === 'disstid')) continue
      const id = decodeURIComponent(part.slice(equals + 1))
      if (DIGITS.test(id)) return id
    } catch {
      // 忽略无效的百分号编码，不影响其他参数。
    }
  }
}

function directId({ source, host, path, query, fragment }: PlatformUrl) {
  const hashRoute = /^!?(\/[^?]*)(?:\?(.*))?$/.exec(fragment)
  if (SONG_OR_ALBUM.test(path) || (hashRoute && SONG_OR_ALBUM.test(hashRoute[1]))) {
    throw new Error('这是歌曲或专辑链接，请粘贴歌单分享链接')
  }

  if (isWyShortHost(host)) return

  const useHashRoute = hashRoute != null && /^\/(?:index\.html|m\/?)?$/i.test(path)
  const route = useHashRoute ? hashRoute[1] : path
  const match = (source === 'wy' ? WY_PLAYLIST_PATH : TX_PLAYLIST_PATH).exec(route)
  if (!match && !(source === 'tx' && TX_QUERY_PATH.test(route))) return

  // 只有已知的歌单路由才接受查询参数，不能把歌曲、用户或分享者的 ID 当作歌单 ID。
  if (match?.[1]) return match[1]
  if (useHashRoute) return queryId(source, hashRoute[2] ?? '') ?? queryId(source, query)
  return queryId(source, query) ?? (hashRoute ? undefined : queryId(source, fragment.replace(/^\?/, '')))
}

function isShortLink({ host, path, query, standardPort }: PlatformUrl) {
  if (!standardPort) return false
  if (isWyShortHost(host)) return /^\/[\w-]+\/?$/.test(path)
  return (host === 'c.y.qq.com' || host === 'c6.y.qq.com') &&
    /^\/base\/fcgi-bin\/u\/?$/.test(path) && /(?:^|&)__=[^&]+/.test(query)
}

function checkAbort(signal: AbortSignal) {
  if (!signal.aborted) return
  const error = new Error('已取消导入歌单')
  error.name = 'AbortError'
  throw error
}

export async function resolvePlaylistImport(input: string, fallbackSource: PlaylistImportSource, signal: AbortSignal): Promise<{ source: PlaylistImportSource, id: string }> {
  checkAbort(signal)
  const value = input.trim()
  if (DIGITS.test(value)) return { source: fallbackSource, id: value }

  const link = COPY_URL.exec(value)?.[1].replace(/[.,;!?]+$/g, '').replace(/&amp;/gi, '&')
  if (!link || !/^https?:\/\//i.test(link)) throw new Error(INPUT_ERROR)
  const initial = parsePlatformUrl(link)
  const initialId = directId(initial)
  if (initialId) return { source: initial.source, id: initialId }
  if (!isShortLink(initial)) throw new Error(UNRECOGNIZED)

  let response: Response
  try {
    // RN 由原生网络层跟随重定向；不把输入里的 fragment 带入跳转，也不发送登录 Cookie。
    response = await fetch(link.split('#', 1)[0], { signal, credentials: 'omit', redirect: 'follow' })
  } catch {
    checkAbort(signal)
    // 网络错误可能包含完整短链，不向界面转发原文。
    throw new Error(SHORT_LINK_ERROR)
  }
  checkAbort(signal)
  if (!response.url) throw new Error(SHORT_LINK_ERROR)
  const final = parsePlatformUrl(response.url)
  const id = directId(final)
  if (!id) throw new Error(response.ok ? UNRECOGNIZED : SHORT_LINK_ERROR)
  return { source: final.source, id }
}
