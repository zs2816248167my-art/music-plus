export type PlaylistImportSource = 'wy' | 'tx'

interface PlatformUrl {
  source: PlaylistImportSource
  host: string
  path: string
  query: string
  fragment: string
  standardPort: boolean
}

const shu_ru_cuo_wu_ti_shi = '请输入歌单分享链接或歌单 ID'
const ping_tai_cuo_wu_ti_shi = '请使用网易云音乐或 QQ 音乐的歌单分享链接'
const wu_fa_shi_bie_ti_shi = '无法识别歌单，请检查分享链接或输入歌单 ID'
const duan_lian_jie_cuo_wu_ti_shi = '无法解析歌单短链接，请检查网络，或粘贴展开后的歌单链接'

const chun_shu_zi_zheng_ze = /^\d+$/
const fen_xiang_lian_jie_zheng_ze = /(?:^|[^a-z\d+.-])((?:https?:|[a-z][a-z\d+.-]*:\/\/)[^\s<>"'`()[\]{}，。；、！？：（）【】「」『』《》“”‘’…]*)/i
// RN 0.73 的 URL 不提供 hostname、pathname、hash 等 getter，仅拆分这里需要的 HTTP(S) 链接。
const wang_ye_lian_jie_zheng_ze = /^(https?):\/\/([a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*)\.?(?::(\d{1,5}))?(\/[^?#]*)?(?:\?([^#]*))?(?:#(.*))?$/i
const wang_yi_ge_dan_lu_jing_zheng_ze = /^\/(?:(?:g\/)?m\/)?playlist(?:\/(\d+)(?:\/\d+(?:\/[\w-]+)?)?)?\/?$/i
const qq_ge_dan_lu_jing_zheng_ze = /^\/(?:n\/(?:yqq|ryqq(?:_v2)?)\/)?(?:playlist|playsquare|songlist)(?:\/(\d+))?(?:\.html)?\/?$/i
const qq_cha_xun_lu_jing_zheng_ze = /^\/(?:n2\/m\/share\/details\/taoge\.html|n\/m\/detail\/taoge\/index\.html|w\/taoge\.html|qzone\/fcg-bin\/fcg_ucc_getcdinfo_byids_cp\.fcg)\/?$/i
const dan_qu_huo_zhuan_ji_zheng_ze = /\/(?:song(?:detail)?|playsong|album(?:detail)?)(?:[/.]|$)/i

function shi_fou_pi_pei_yu_ming(zhu_ji_ming: string, mu_biao_yu_ming: string) {
  return zhu_ji_ming === mu_biao_yu_ming || zhu_ji_ming.endsWith(`.${mu_biao_yu_ming}`)
}

function shi_fou_wang_yi_duan_lian_zhu_ji(zhu_ji_ming: string) {
  return shi_fou_pi_pei_yu_ming(zhu_ji_ming, '163cn.tv') || shi_fou_pi_pei_yu_ming(zhu_ji_ming, '163cn.com')
}

function jie_xi_ping_tai_lian_jie(lian_jie_wen_ben: string): PlatformUrl {
  // eslint-disable-next-line no-control-regex -- 不接受原生网络层可能忽略或规范化的字符。
  const pi_pei_jie_guo = /[\\\s\u0000-\u001f\u007f]/.test(lian_jie_wen_ben) ? null : wang_ye_lian_jie_zheng_ze.exec(lian_jie_wen_ben)
  if (!pi_pei_jie_guo) throw new Error(ping_tai_cuo_wu_ti_shi)
  const [, xie_yi, yuan_shi_zhu_ji, duan_kou, lu_jing = '/', cha_xun_chuan = '', mao_dian = ''] = pi_pei_jie_guo
  const zhu_ji_ming = yuan_shi_zhu_ji.toLowerCase()
  const yin_yuan = shi_fou_pi_pei_yu_ming(zhu_ji_ming, 'music.163.com') || shi_fou_wang_yi_duan_lian_zhu_ji(zhu_ji_ming)
    ? 'wy'
    : shi_fou_pi_pei_yu_ming(zhu_ji_ming, 'y.qq.com')
      ? 'tx'
      : null
  if (!yin_yuan || (duan_kou != null && (Number(duan_kou) === 0 || Number(duan_kou) > 65535))) throw new Error(ping_tai_cuo_wu_ti_shi)
  const shi_fou_biao_zhun_duan_kou = duan_kou == null || Number(duan_kou) === (xie_yi.toLowerCase() === 'https' ? 443 : 80)
  return { source: yin_yuan, host: zhu_ji_ming, path: lu_jing, query: cha_xun_chuan, fragment: mao_dian, standardPort: shi_fou_biao_zhun_duan_kou }
}

function ti_qu_cha_xun_ge_dan_biao_shi(yin_yuan: PlaylistImportSource, cha_xun_chuan: string) {
  for (const can_shu_pian_duan of cha_xun_chuan.split('&')) {
    const deng_hao_wei_zhi = can_shu_pian_duan.indexOf('=')
    if (deng_hao_wei_zhi < 0) continue
    try {
      const can_shu_jian = decodeURIComponent(can_shu_pian_duan.slice(0, deng_hao_wei_zhi)).toLowerCase()
      if (can_shu_jian !== 'id' && can_shu_jian !== 'playlistid' && can_shu_jian !== 'listid' && !(yin_yuan === 'tx' && can_shu_jian === 'disstid')) continue
      const ge_dan_biao_shi = decodeURIComponent(can_shu_pian_duan.slice(deng_hao_wei_zhi + 1))
      if (chun_shu_zi_zheng_ze.test(ge_dan_biao_shi)) return ge_dan_biao_shi
    } catch {
      // 忽略无效的百分号编码，不影响其他参数。
    }
  }
}

function ti_qu_zhi_lian_ge_dan_biao_shi({ source: yin_yuan, host: zhu_ji_ming, path: lu_jing, query: cha_xun_chuan, fragment: mao_dian }: PlatformUrl) {
  const mao_dian_lu_you = /^!?(\/[^?]*)(?:\?(.*))?$/.exec(mao_dian)
  if (dan_qu_huo_zhuan_ji_zheng_ze.test(lu_jing) || (mao_dian_lu_you && dan_qu_huo_zhuan_ji_zheng_ze.test(mao_dian_lu_you[1]))) {
    throw new Error('这是歌曲或专辑链接，请粘贴歌单分享链接')
  }

  if (shi_fou_wang_yi_duan_lian_zhu_ji(zhu_ji_ming)) return

  const shi_yong_mao_dian_lu_you = mao_dian_lu_you != null && /^\/(?:index\.html|m\/?)?$/i.test(lu_jing)
  const you_xiao_lu_you = shi_yong_mao_dian_lu_you ? mao_dian_lu_you[1] : lu_jing
  const lu_you_pi_pei = (yin_yuan === 'wy' ? wang_yi_ge_dan_lu_jing_zheng_ze : qq_ge_dan_lu_jing_zheng_ze).exec(you_xiao_lu_you)
  if (!lu_you_pi_pei && !(yin_yuan === 'tx' && qq_cha_xun_lu_jing_zheng_ze.test(you_xiao_lu_you))) return

  // 只有已知的歌单路由才接受查询参数，不能把歌曲、用户或分享者的 ID 当作歌单 ID。
  if (lu_you_pi_pei?.[1]) return lu_you_pi_pei[1]
  if (shi_yong_mao_dian_lu_you) return ti_qu_cha_xun_ge_dan_biao_shi(yin_yuan, mao_dian_lu_you[2] ?? '') ?? ti_qu_cha_xun_ge_dan_biao_shi(yin_yuan, cha_xun_chuan)
  return ti_qu_cha_xun_ge_dan_biao_shi(yin_yuan, cha_xun_chuan) ?? (mao_dian_lu_you ? undefined : ti_qu_cha_xun_ge_dan_biao_shi(yin_yuan, mao_dian.replace(/^\?/, '')))
}

function shi_fou_duan_lian_jie({ host: zhu_ji_ming, path: lu_jing, query: cha_xun_chuan, standardPort: shi_fou_biao_zhun_duan_kou }: PlatformUrl) {
  if (!shi_fou_biao_zhun_duan_kou) return false
  if (shi_fou_wang_yi_duan_lian_zhu_ji(zhu_ji_ming)) return /^\/[\w-]+\/?$/.test(lu_jing)
  return (zhu_ji_ming === 'c.y.qq.com' || zhu_ji_ming === 'c6.y.qq.com') &&
    /^\/base\/fcgi-bin\/u\/?$/.test(lu_jing) && /(?:^|&)__=[^&]+/.test(cha_xun_chuan)
}

function jian_cha_qu_xiao_xin_hao(zhong_duan_xin_hao: AbortSignal) {
  if (!zhong_duan_xin_hao.aborted) return
  const qu_xiao_cuo_wu = new Error('已取消导入歌单')
  qu_xiao_cuo_wu.name = 'AbortError'
  throw qu_xiao_cuo_wu
}

export async function resolvePlaylistImport(shu_ru_wen_ben: string, mo_ren_yin_yuan: PlaylistImportSource, zhong_duan_xin_hao: AbortSignal): Promise<{ source: PlaylistImportSource, id: string }> {
  jian_cha_qu_xiao_xin_hao(zhong_duan_xin_hao)
  const qing_li_shu_ru = shu_ru_wen_ben.trim()
  if (chun_shu_zi_zheng_ze.test(qing_li_shu_ru)) return { source: mo_ren_yin_yuan, id: qing_li_shu_ru }

  const ti_qu_lian_jie = fen_xiang_lian_jie_zheng_ze.exec(qing_li_shu_ru)?.[1].replace(/[.,;!?]+$/g, '').replace(/&amp;/gi, '&')
  if (!ti_qu_lian_jie || !/^https?:\/\//i.test(ti_qu_lian_jie)) throw new Error(shu_ru_cuo_wu_ti_shi)
  const chu_shi_lian_jie = jie_xi_ping_tai_lian_jie(ti_qu_lian_jie)
  const chu_shi_ge_dan_biao_shi = ti_qu_zhi_lian_ge_dan_biao_shi(chu_shi_lian_jie)
  if (chu_shi_ge_dan_biao_shi) return { source: chu_shi_lian_jie.source, id: chu_shi_ge_dan_biao_shi }
  if (!shi_fou_duan_lian_jie(chu_shi_lian_jie)) throw new Error(wu_fa_shi_bie_ti_shi)

  let tiao_zhuan_xiang_ying: Response
  try {
    // RN 由原生网络层跟随重定向；不把输入里的 fragment 带入跳转，也不发送登录 Cookie。
    tiao_zhuan_xiang_ying = await fetch(ti_qu_lian_jie.split('#', 1)[0], { signal: zhong_duan_xin_hao, credentials: 'omit', redirect: 'follow' })
  } catch {
    jian_cha_qu_xiao_xin_hao(zhong_duan_xin_hao)
    // 网络错误可能包含完整短链，不向界面转发原文。
    throw new Error(duan_lian_jie_cuo_wu_ti_shi)
  }
  jian_cha_qu_xiao_xin_hao(zhong_duan_xin_hao)
  if (!tiao_zhuan_xiang_ying.url) throw new Error(duan_lian_jie_cuo_wu_ti_shi)
  const zui_zhong_lian_jie = jie_xi_ping_tai_lian_jie(tiao_zhuan_xiang_ying.url)
  const zui_zhong_ge_dan_biao_shi = ti_qu_zhi_lian_ge_dan_biao_shi(zui_zhong_lian_jie)
  if (!zui_zhong_ge_dan_biao_shi) throw new Error(tiao_zhuan_xiang_ying.ok ? wu_fa_shi_bie_ti_shi : duan_lian_jie_cuo_wu_ti_shi)
  return { source: zui_zhong_lian_jie.source, id: zui_zhong_ge_dan_biao_shi }
}
