import kw from './kw'
import kg from './kg'
import tx from './tx'
import wy from './wy'
import mg from './mg'
// import bd from './bd'
import xm from './xm'
import { supportQuality } from './api-source'
import { rankMusicVersions } from '../musicVersionMatch'


const lai_yuan_zu = {
  sources: [
    {
      name: '酷我音乐',
      id: 'kw',
    },
    {
      name: '酷狗音乐',
      id: 'kg',
    },
    {
      name: 'QQ音乐',
      id: 'tx',
    },
    {
      name: '网易音乐',
      id: 'wy',
    },
    {
      name: '咪咕音乐',
      id: 'mg',
    },
    // {
    //   name: '百度音乐',
    //   id: 'bd',
    // },
  ],
  kw,
  kg,
  tx,
  wy,
  mg,
  // bd,
  xm,
}
export default {
  ...lai_yuan_zu,
  supportQuality,
}

export const init = () => {
  const ren_wu_zu_2 = []
  for (let lai_yuan_3 of lai_yuan_zu.sources) {
    let bian_liang_sm = lai_yuan_zu[lai_yuan_3.id]
    bian_liang_sm && bian_liang_sm.init && ren_wu_zu_2.push(bian_liang_sm.init())
  }
  return Promise.all(ren_wu_zu_2)
}


export const searchMusic = async({ name: ming_cheng, singer: ge_shou, source: wen_ben_2, limit: xian_zhi = 25 }) => {
  const qu_kong_zi_fu_chuan = zi_fu_chuan => typeof zi_fu_chuan == 'string' ? zi_fu_chuan.trim() : zi_fu_chuan
  const yin_yue_ming_cheng = qu_kong_zi_fu_chuan(ming_cheng)
  const ren_wu_zu = []
  const bian_liang_exclude_lai_yuan = ['xm']
  for (const lai_yuan_2 of lai_yuan_zu.sources) {
    if (!lai_yuan_zu[lai_yuan_2.id].musicSearch || lai_yuan_2.id == wen_ben_2 || bian_liang_exclude_lai_yuan.includes(lai_yuan_2.id)) continue
    ren_wu_zu.push(lai_yuan_zu[lai_yuan_2.id].musicSearch.search(`${yin_yue_ming_cheng} ${ge_shou || ''}`.trim(), 1, xian_zhi).catch(_ => null))
  }
  return (await Promise.all(ren_wu_zu)).filter(wen_ben => wen_ben)
}

export const findMusic = async(yin_yue_xin_xi) => {
  const lie_biao_zu = await searchMusic({ name: yin_yue_xin_xi.name, singer: yin_yue_xin_xi.singer, source: yin_yue_xin_xi.source, limit: 25 })
  const hou_xuan_zu = lie_biao_zu.flatMap(lai_yuan => rankMusicVersions(yin_yue_xin_xi, Array.isArray(lai_yuan.list) ? lai_yuan.list : []).slice(0, 1))
  return rankMusicVersions(yin_yue_xin_xi, hou_xuan_zu)
}


/**
 * 流式增量跨平台搜索：每个平台返回后立即执行严格版本匹配并回调推送，
 * 避免被最慢平台拖住整个换源起播路径。
 */
export const findMusicIncremental = (yin_yue_xin_xi, hui_diao_hou_xuan, xian_zhi = 25) => {
  const qu_kong_zi_fu_chuan = zi_fu_chuan => typeof zi_fu_chuan == 'string' ? zi_fu_chuan.trim() : zi_fu_chuan
  const yin_yue_ming_cheng = qu_kong_zi_fu_chuan(yin_yue_xin_xi.name)
  const bian_liang_exclude_lai_yuan = ['xm']
  const quan_bu_hou_xuan = []
  const ren_wu_zu = []
  for (const lai_yuan_2 of lai_yuan_zu.sources) {
    if (!lai_yuan_zu[lai_yuan_2.id].musicSearch || lai_yuan_2.id == yin_yue_xin_xi.source || bian_liang_exclude_lai_yuan.includes(lai_yuan_2.id)) continue
    const dan_ping_tai = lai_yuan_zu[lai_yuan_2.id].musicSearch
      .search(`${yin_yue_ming_cheng} ${yin_yue_xin_xi.singer || ''}`.trim(), 1, xian_zhi)
      .then(jie_guo => {
        const lie_biao = Array.isArray(jie_guo?.list) ? jie_guo.list : []
        const zui_jia = rankMusicVersions(yin_yue_xin_xi, lie_biao).slice(0, 1)
        if (zui_jia.length) {
          quan_bu_hou_xuan.push(...zui_jia)
          try { hui_diao_hou_xuan?.(zui_jia) } catch {}
        }
        return zui_jia
      })
      .catch(() => [])
    ren_wu_zu.push(dan_ping_tai)
  }
  return Promise.all(ren_wu_zu).then(() => rankMusicVersions(yin_yue_xin_xi, quan_bu_hou_xuan))
}
