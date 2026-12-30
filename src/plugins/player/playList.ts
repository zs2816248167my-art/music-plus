import TrackPlayer, { State } from 'react-native-track-player'
import BackgroundTimer from 'react-native-background-timer'
import { defaultUrl } from '@/config'
import settingState from '@/store/setting/state'
import playerState from '@/store/player/state'

const bo_fang_dui_lie: LX.Player.Track[] = []

const mo_ren_yong_hu_dai_li = 'Mozilla/5.0 (Linux; Android 10; Pixel 3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Mobile Safari/537.36'
const di_zhi_zheng_ze = /^(https?:\/\/.+|\/.+)/

const tian_jia_yin_gui = async(yin_gui_zu: LX.Player.Track[]) => {
  const jie_guo = await (TrackPlayer.add(yin_gui_zu) as unknown as Promise<unknown>)
  return typeof jie_guo == 'number' ? jie_guo : undefined
}

export const state = {
  isPlaying: false,
  prevDuration: -1,
}

const zheng_li_ge_qu_xin_xi = (ge_qu_xin_xi: LX.Player.PlayMusic) => {
  return 'progress' in ge_qu_xin_xi ? {
    id: ge_qu_xin_xi.id,
    pic: ge_qu_xin_xi.metadata.musicInfo.meta.picUrl,
    name: ge_qu_xin_xi.metadata.musicInfo.name,
    singer: ge_qu_xin_xi.metadata.musicInfo.singer,
    album: ge_qu_xin_xi.metadata.musicInfo.meta.albumName,
  } : {
    id: ge_qu_xin_xi.id,
    pic: ge_qu_xin_xi.meta.picUrl,
    name: ge_qu_xin_xi.name,
    singer: ge_qu_xin_xi.singer,
    album: ge_qu_xin_xi.meta.albumName,
  }
}

const huo_qu_dang_qian_wan_zheng_ge_ci = (mu_biao_biao_shi: string | null) => {
  return (settingState.setting['player.isShowBluetoothFullLyric'] && mu_biao_biao_shi &&
      playerState.musicInfo.id == mu_biao_biao_shi && playerState.musicInfo.lrc)
    ? playerState.musicInfo.lrc
    : undefined
}

export interface TrackPlayOptions {
  cacheKey?: string
  cacheOnly?: boolean
  headers?: Record<string, string>
}

const gou_jian_yin_gui = (
  ge_qu_xin_xi: LX.Player.PlayMusic,
  bo_fang_di_zhi?: LX.Player.Track['url'],
  shi_chang?: LX.Player.Track['duration'],
  xuan_xiang?: TrackPlayOptions,
): LX.Player.Track[] => {
  const ge_qu_zi_liao = zheng_li_ge_qu_xin_xi(ge_qu_xin_xi)
  const yin_gui = [] as LX.Player.Track[]
  const xian_shi_tong_zhi_feng_mian = settingState.setting['player.isShowNotificationImage']
  const zhuan_ji = ge_qu_zi_liao.album || undefined
  const feng_mian = xian_shi_tong_zhi_feng_mian && ge_qu_zi_liao.pic && di_zhi_zheng_ze.test(ge_qu_zi_liao.pic) ? ge_qu_zi_liao.pic : undefined
  const ge_ci = huo_qu_dang_qian_wan_zheng_ge_ci(ge_qu_zi_liao.id)
  if (bo_fang_di_zhi) {
    yin_gui.push({
      id: `${ge_qu_zi_liao.id}__//${Math.random()}__//${bo_fang_di_zhi}`,
      url: bo_fang_di_zhi,
      title: ge_qu_zi_liao.name || 'Unknow',
      artist: ge_qu_zi_liao.singer || 'Unknow',
      album: zhuan_ji,
      artwork: feng_mian,
      userAgent: mo_ren_yong_hu_dai_li,
      musicId: ge_qu_zi_liao.id,
      lyric: ge_ci,
      duration: shi_chang,
      ...(xuan_xiang?.cacheKey ? { cacheKey: xuan_xiang.cacheKey } : {}),
      ...(xuan_xiang?.cacheOnly ? { cacheOnly: true } : {}),
      ...(xuan_xiang?.headers ? { headers: xuan_xiang.headers } : {}),
    })
  }
  yin_gui.push({
    id: `${ge_qu_zi_liao.id}__//${Math.random()}__//default`,
    url: defaultUrl,
    title: ge_qu_zi_liao.name || 'Unknow',
    artist: ge_qu_zi_liao.singer || 'Unknow',
    album: zhuan_ji,
    artwork: feng_mian,
    musicId: ge_qu_zi_liao.id,
    lyric: ge_ci,
    duration: 0,
  })
  return yin_gui
}

export const isTempTrack = (yin_gui_biao_shi: string) => /\/\/default$/.test(yin_gui_biao_shi)

export const getCurrentTrackId = async() => {
  const dang_qian_yin_gui_suo_yin = await TrackPlayer.getCurrentTrack()
  return bo_fang_dui_lie[dang_qian_yin_gui_suo_yin]?.id
}
export const getCurrentTrack = async() => {
  const dang_qian_yin_gui_suo_yin = await TrackPlayer.getCurrentTrack()
  return bo_fang_dui_lie[dang_qian_yin_gui_suo_yin]
}

export const updateMetaData = async(ge_qu_xin_xi: LX.Player.MusicInfo, shi_fou_bo_fang: boolean, qiang_zhi_geng_xin = false) => {
  if (!qiang_zhi_geng_xin && shi_fou_bo_fang == state.isPlaying) {
    const shi_chang = await TrackPlayer.getDuration()
    if (state.prevDuration != shi_chang) {
      state.prevDuration = shi_chang
      const yin_gui_xin_xi = await getCurrentTrack()
      if (yin_gui_xin_xi && ge_qu_xin_xi) {
        delayUpdateMusicInfo(ge_qu_xin_xi)
      }
    }
  } else {
    const [shi_chang, yin_gui_xin_xi] = await Promise.all([TrackPlayer.getDuration(), getCurrentTrack()])
    state.prevDuration = shi_chang
    if (yin_gui_xin_xi && ge_qu_xin_xi) {
      delayUpdateMusicInfo(ge_qu_xin_xi)
    }
  }
}

export const initTrackInfo = async(ge_qu_xin_xi: LX.Player.PlayMusic, ge_qu_zi_liao: LX.Player.MusicInfo) => {
  const yin_gui_zu = gou_jian_yin_gui(ge_qu_xin_xi)
  const xin_zeng_suo_yin = await tian_jia_yin_gui(yin_gui_zu)
  bo_fang_dui_lie.push(...yin_gui_zu)
  let suo_yin = typeof xin_zeng_suo_yin == 'number' ? xin_zeng_suo_yin : bo_fang_dui_lie.length - yin_gui_zu.length
  if (suo_yin < 0) {
    const yuan_sheng_dui_lie = await TrackPlayer.getQueue() as LX.Player.Track[]
    bo_fang_dui_lie.splice(0, bo_fang_dui_lie.length, ...yuan_sheng_dui_lie)
    suo_yin = yuan_sheng_dui_lie.findIndex(tiao_mu => tiao_mu.id == yin_gui_zu[0].id)
  }
  await TrackPlayer.skip(suo_yin)
  delayUpdateMusicInfo(ge_qu_zi_liao)
}

let qing_li_cheng_nuo = Promise.resolve()

const an_pai_dui_lie_qing_li = (yin_gui_zu: LX.Player.Track[]) => {
  const bao_liu_biao_shi = new Set(yin_gui_zu.map(tiao_mu => tiao_mu.id))
  const ben_ci_qing_li = (async() => {
    const yuan_sheng_dui_lie = await TrackPlayer.getQueue() as LX.Player.Track[]
    const dang_qian_suo_yin = await TrackPlayer.getCurrentTrack()
    const dai_shan_suo_yin = yuan_sheng_dui_lie
      .map((tiao_mu, suo_yin) => bao_liu_biao_shi.has(tiao_mu.id) || suo_yin == dang_qian_suo_yin ? -1 : suo_yin)
      .filter(suo_yin => suo_yin >= 0)
    try {
      if (dai_shan_suo_yin.length) await TrackPlayer.remove(dai_shan_suo_yin)
    } finally {
      const tong_bu_hou_dui_lie = await TrackPlayer.getQueue() as LX.Player.Track[]
      bo_fang_dui_lie.splice(0, bo_fang_dui_lie.length, ...tong_bu_hou_dui_lie)
    }
  })().catch(() => {})
  qing_li_cheng_nuo = ben_ci_qing_li
}

const zhi_xing_bo_fang = async(
  ge_qu_xin_xi: LX.Player.PlayMusic,
  bo_fang_di_zhi: string,
  qi_bo_shi_jian: number,
  zi_dong_bo_fang = true,
  shi_fou_guo_qi = () => false,
  xuan_xiang?: TrackPlayOptions,
  dai_ci = 0,
) => {
  const yin_gui_zu = gou_jian_yin_gui(ge_qu_xin_xi, bo_fang_di_zhi, undefined, xuan_xiang)
  const yin_gui = yin_gui_zu[0]

  // 优先走原生原子 playTrackNow：将 5~8 次 RN Bridge 异步往返压成 1 次原生调用
  const yuan_sheng_bo_fang = (TrackPlayer as unknown as {
    playTrackNow?: (tracks: LX.Player.Track[], seekSeconds: number, autoPlay: boolean, generation: number) => Promise<number>
  }).playTrackNow
  if (typeof yuan_sheng_bo_fang == 'function') {
    if (shi_fou_guo_qi()) return
    const shi_ji_zi_dong_bo_fang = global.lx.restorePlayInfo != null ? false : zi_dong_bo_fang
    if (global.lx.restorePlayInfo != null) global.lx.restorePlayInfo = null
    const jie_guo_suo_yin = await yuan_sheng_bo_fang(yin_gui_zu, Math.max(0, qi_bo_shi_jian), shi_ji_zi_dong_bo_fang, dai_ci)
    if (shi_fou_guo_qi() || jie_guo_suo_yin < 0) return
    bo_fang_dui_lie.splice(0, bo_fang_dui_lie.length, ...yin_gui_zu)
    return
  }

  await qing_li_cheng_nuo.catch(() => {})
  if (shi_fou_guo_qi()) return
  const dang_qian_yin_gui_suo_yin = await TrackPlayer.getCurrentTrack()
  if (shi_fou_guo_qi()) return
  const ben_di_chang_du = bo_fang_dui_lie.length
  const xin_zeng_suo_yin = await tian_jia_yin_gui(yin_gui_zu)
  bo_fang_dui_lie.push(...yin_gui_zu)
  if (shi_fou_guo_qi()) return
  let mu_biao_suo_yin = typeof xin_zeng_suo_yin == 'number' ? xin_zeng_suo_yin : bo_fang_dui_lie.length - yin_gui_zu.length
  if (mu_biao_suo_yin < 0 || bo_fang_dui_lie[mu_biao_suo_yin]?.id != yin_gui.id || (typeof xin_zeng_suo_yin != 'number' && dang_qian_yin_gui_suo_yin != null && dang_qian_yin_gui_suo_yin >= ben_di_chang_du)) {
    const yuan_sheng_dui_lie = await TrackPlayer.getQueue() as LX.Player.Track[]
    if (shi_fou_guo_qi()) return
    bo_fang_dui_lie.splice(0, bo_fang_dui_lie.length, ...yuan_sheng_dui_lie)
    mu_biao_suo_yin = yuan_sheng_dui_lie.findIndex(tiao_mu => tiao_mu.id == yin_gui.id)
  }
  if (mu_biao_suo_yin < 0) throw new Error(`Track not found in native queue: ${yin_gui.id}`)
  await TrackPlayer.skip(mu_biao_suo_yin)
  if (shi_fou_guo_qi()) return

  if (dang_qian_yin_gui_suo_yin == null) {
    if (!isTempTrack(yin_gui.id as string)) {
      if (qi_bo_shi_jian) {
        await TrackPlayer.seekTo(qi_bo_shi_jian)
        if (shi_fou_guo_qi()) return
      }
      if (global.lx.restorePlayInfo != null || !zi_dong_bo_fang) {
        await TrackPlayer.pause()

        global.lx.restorePlayInfo = null
      } else {
        await TrackPlayer.play()
      }
    }
  } else {
    if (!isTempTrack(yin_gui.id as string)) {
      if (qi_bo_shi_jian > 0) {
        await TrackPlayer.pause()
        await TrackPlayer.seekTo(qi_bo_shi_jian)
        if (shi_fou_guo_qi()) return
      }
      if (zi_dong_bo_fang) await TrackPlayer.play()
      else if (qi_bo_shi_jian == 0) await TrackPlayer.pause()
    }
  }

  if (bo_fang_dui_lie.length > 2) {
    an_pai_dui_lie_qing_li(yin_gui_zu)
  }
}
let bo_fang_cheng_nuo = Promise.resolve()
let cao_zuo_xu_hao = 0
let qie_ge_zan_ting_cheng_nuo = Promise.resolve()
export const prepareSwitch = () => {
  const ben_ci_xu_hao = ++cao_zuo_xu_hao
  const yuan_sheng_kai_shi = (TrackPlayer as unknown as { beginSwitch?: (generation: number) => Promise<void> }).beginSwitch
  if (typeof yuan_sheng_kai_shi == 'function') {
    qie_ge_zan_ting_cheng_nuo = Promise.resolve(yuan_sheng_kai_shi(ben_ci_xu_hao)).catch(() => {})
  } else {
    qie_ge_zan_ting_cheng_nuo = Promise.resolve(TrackPlayer.pause()).catch(() => {})
  }
  void qie_ge_zan_ting_cheng_nuo
  return ben_ci_xu_hao
}
export const playMusic = async(
  ge_qu_xin_xi: LX.Player.PlayMusic,
  bo_fang_di_zhi: string,
  qi_bo_shi_jian: number,
  zi_dong_bo_fang = true,
  xuan_xiang?: TrackPlayOptions,
) => {
  const ben_ci_xu_hao = ++cao_zuo_xu_hao
  const bo_fang_ren_wu = bo_fang_cheng_nuo.catch(() => {}).then(async() => {
    if (ben_ci_xu_hao != cao_zuo_xu_hao) return
    await qie_ge_zan_ting_cheng_nuo
    if (ben_ci_xu_hao != cao_zuo_xu_hao) return
    await zhi_xing_bo_fang(ge_qu_xin_xi, bo_fang_di_zhi, qi_bo_shi_jian, zi_dong_bo_fang, () => ben_ci_xu_hao != cao_zuo_xu_hao, xuan_xiang, ben_ci_xu_hao)
  })
  bo_fang_cheng_nuo = bo_fang_ren_wu
  return bo_fang_ren_wu
}

let shang_ci_feng_mian: string | undefined
const geng_xin_yuan_shu_ju = async(ge_qu_zi_liao: LX.Player.MusicInfo) => {
  const xian_shi_tong_zhi_feng_mian = settingState.setting['player.isShowNotificationImage']

  const bo_fang_zhuang_tai = await TrackPlayer.getState()
  state.isPlaying = bo_fang_zhuang_tai == State.Playing
  let feng_mian = xian_shi_tong_zhi_feng_mian ? ge_qu_zi_liao.pic ?? shang_ci_feng_mian : undefined
  if (ge_qu_zi_liao.pic) shang_ci_feng_mian = ge_qu_zi_liao.pic
  let biao_ti: string
  let yi_shu_jia: string
  if (playerState.lastLyric == null) {
    biao_ti = ge_qu_zi_liao.name ?? 'Unknow'
    yi_shu_jia = ge_qu_zi_liao.singer ?? 'Unknow'
  } else {
    biao_ti = playerState.lastLyric
    yi_shu_jia = `${ge_qu_zi_liao.name}${ge_qu_zi_liao.singer ? ` - ${ge_qu_zi_liao.singer}` : ''}`
  }
  await TrackPlayer.updateNowPlayingMetadata({
    title: biao_ti,
    artist: yi_shu_jia,
    album: ge_qu_zi_liao.album ?? undefined,
    artwork: feng_mian,
    duration: state.prevDuration || 0,
    lyric: huo_qu_dang_qian_wan_zheng_ge_ci(ge_qu_zi_liao.id),
  }, state.isPlaying)
}

// 解决快速切歌导致的通知栏歌曲信息与当前播放歌曲对不上的问题
const yuan_shu_ju_fang_dou_gong_ju = {
  updateMetaPromise: Promise.resolve(),
  musicInfo: null as LX.Player.MusicInfo | null,
  debounce(hui_diao: (ge_qu_xin_xi: LX.Player.MusicInfo) => void | Promise<void>) {
    let yan_chi_zhi_xing = false
    let ding_shi_qi: number | null = null
    let dai_geng_xin_ge_qu: LX.Player.MusicInfo | null = null
    return (ge_qu_xin_xi: LX.Player.MusicInfo) => {
      if (ding_shi_qi) {
        BackgroundTimer.clearTimeout(ding_shi_qi)
        ding_shi_qi = null
      }

      if (yan_chi_zhi_xing) {
        dai_geng_xin_ge_qu = ge_qu_xin_xi
        ding_shi_qi = BackgroundTimer.setTimeout(() => {
          ding_shi_qi = null
          let ge_qu_xin_xi = dai_geng_xin_ge_qu
          dai_geng_xin_ge_qu = null
          if (!ge_qu_xin_xi) return

          void hui_diao(ge_qu_xin_xi)
        }, 500)
      } else {
        yan_chi_zhi_xing = true
        void hui_diao(ge_qu_xin_xi)
        BackgroundTimer.setTimeout(() => {
          yan_chi_zhi_xing = false
        }, 500)
      }
    }
  },
  init() {
    return this.debounce(async(ge_qu_xin_xi: LX.Player.MusicInfo) => {
      this.musicInfo = ge_qu_xin_xi
      return this.updateMetaPromise.then(() => {
        if (this.musicInfo?.id === ge_qu_xin_xi.id) {
          this.updateMetaPromise = geng_xin_yuan_shu_ju(ge_qu_xin_xi)
        }
      })
    })
  },
}

export const delayUpdateMusicInfo = yuan_shu_ju_fang_dou_gong_ju.init()
