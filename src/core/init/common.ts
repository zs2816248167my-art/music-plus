// import musicSdk from '@/utils/musicSdk'
// import commonActions from '@/store/common/action'
import playerState from '@/store/player/state'
import { prefetch } from '@/components/common/ImageBackground'
import { setBgPic } from '@/core/common'

// const handleUpdateSourceNmaes = () => {
//   const prefix = settingState.setting['common.sourceNameType'] == 'real' ? 'source_' : 'source_alias_'
//   const sourceNames: Record<LX.OnlineSource | 'all', string> = {
//     kw: 'kw',
//     tx: 'tx',
//     kg: 'kg',
//     mg: 'mg',
//     wy: 'wy',
//     // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
//     all: global.i18n.t(prefix + 'all' as any),
//   }
//   for (const { id } of musicSdk.sources) {
//     // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
//     sourceNames[id as LX.OnlineSource] = global.i18n.t(prefix + id as any)
//   }
//   commonActions.setSourceNames(sourceNames)
// }
const ge_shi_hua_zi_yuan_zhi = <T extends string | null>(di_zhi: T) => {
  return (typeof di_zhi == 'string' && di_zhi.startsWith('/')) ? `file://${di_zhi}` : di_zhi
}

export default async(she_zhi_2: LX.AppSetting) => {
  // const handleConfigUpdated = (keys: Array<keyof LX.AppSetting>, setting: Partial<LX.AppSetting>) => {
  //   // if (keys.includes('common.sourceNameType')) handleUpdateSourceNmaes()
  //   handleConfigUpdate(keys, setting)
  // }

  let tu_pian_2 = playerState.musicInfo.pic
  let shi_fou_bian_liang_dynamic_bei_jing = she_zhi_2['theme.dynamicBg']
  const chu_li_geng_xin_tu_pian = (tu_pian: string) => {
    if (!tu_pian) return
    const tu_pian_di_zhi = ge_shi_hua_zi_yuan_zhi(tu_pian)
    void prefetch(tu_pian_di_zhi).then(() => {
      if (tu_pian != playerState.musicInfo.pic || !shi_fou_bian_liang_dynamic_bei_jing) return
      setBgPic(tu_pian_di_zhi)
    })
  }
  const chu_li_tu_pian_geng_xin = () => {
    if (playerState.musicInfo.pic && playerState.musicInfo.pic != playerState.loadErrorPicUrl) {
      // if (playerState.musicInfo.pic != playerState.loadErrorPicUrl) {
      tu_pian_2 = playerState.musicInfo.pic
      if (!shi_fou_bian_liang_dynamic_bei_jing) return
      chu_li_geng_xin_tu_pian(tu_pian_2)
      // .catch(() => {
      //   if (pic != playerState.musicInfo.pic) return
      //   setBgPic(null)
      // })
    }
    // } else {
    //   if (!isDynamicBg) return
    //   setPic(null)
    // }
  }
  const chu_li_pei_zhi_geng_xin = (jian_ming_zu: Array<keyof LX.AppSetting>, she_zhi: Partial<LX.AppSetting>) => {
    if (!jian_ming_zu.includes('theme.dynamicBg')) return
    shi_fou_bian_liang_dynamic_bei_jing = she_zhi['theme.dynamicBg']!
    if (shi_fou_bian_liang_dynamic_bei_jing) {
      if (tu_pian_2) chu_li_geng_xin_tu_pian(tu_pian_2)
    } else setBgPic(null)
  }
  chu_li_tu_pian_geng_xin()
  global.state_event.on('playerMusicInfoChanged', chu_li_tu_pian_geng_xin)
  global.state_event.on('configUpdated', chu_li_pei_zhi_geng_xin)
}
