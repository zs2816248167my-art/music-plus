import { SPLIT_CHAR } from '@/config/constant'
import { getDislikeListRules } from './data'

const bu_xi_huan_xin_xi: LX.Dislike.DislikeInfo = {
  names: new Set(),
  musicNames: new Set(),
  singerNames: new Set(),
  rules: '',
}

export const getDislikeInfo = async() => {
  geng_xin_bu_xi_huan_xin_xi(await getDislikeListRules())
  return bu_xi_huan_xin_xi
}

const geng_xin_bu_xi_huan_xin_xi = (gui_ze_zu_2: string) => {
  bu_xi_huan_xin_xi.names.clear()
  bu_xi_huan_xin_xi.musicNames.clear()
  bu_xi_huan_xin_xi.singerNames.clear()
  const lie_biao: string[] = []
  for (const tiao_mu of gui_ze_zu_2.split('\n')) {
    if (!tiao_mu) continue
    let [ming_cheng, ge_shou] = tiao_mu.split(SPLIT_CHAR.DISLIKE_NAME)
    if (ming_cheng) {
      ming_cheng = ming_cheng.replaceAll(SPLIT_CHAR.DISLIKE_NAME, SPLIT_CHAR.DISLIKE_NAME_ALIAS).toLocaleLowerCase().trim()
      if (ge_shou) {
        ge_shou = ge_shou.replaceAll(SPLIT_CHAR.DISLIKE_NAME, SPLIT_CHAR.DISLIKE_NAME_ALIAS).toLocaleLowerCase().trim()
        const gui_ze = `${ming_cheng}${SPLIT_CHAR.DISLIKE_NAME}${ge_shou}`
        bu_xi_huan_xin_xi.names.add(gui_ze)
        lie_biao.push(gui_ze)
      } else {
        bu_xi_huan_xin_xi.musicNames.add(ming_cheng)
        lie_biao.push(ming_cheng)
      }
    } else if (ge_shou) {
      ge_shou = ge_shou.replaceAll(SPLIT_CHAR.DISLIKE_NAME, SPLIT_CHAR.DISLIKE_NAME_ALIAS).toLocaleLowerCase().trim()
      bu_xi_huan_xin_xi.singerNames.add(ge_shou)
      lie_biao.push(`${SPLIT_CHAR.DISLIKE_NAME}${ge_shou}`)
    }
  }
  bu_xi_huan_xin_xi.rules = Array.from(new Set(lie_biao)).join('\n')
}

export const addDislikeInfo = async(xin_xi_zu: LX.Dislike.DislikeMusicInfo[]) => {
  geng_xin_bu_xi_huan_xin_xi(bu_xi_huan_xin_xi.rules + '\n' + xin_xi_zu.map(xin_xi => `${xin_xi.name ?? ''}${SPLIT_CHAR.DISLIKE_NAME}${xin_xi.singer ?? ''}`).join('\n'))
  return bu_xi_huan_xin_xi
}

export const overwirteDislikeInfo = async(gui_ze_zu: string) => {
  geng_xin_bu_xi_huan_xin_xi(gui_ze_zu)
  return bu_xi_huan_xin_xi
}

export const clearDislikeInfo = async() => {
  geng_xin_bu_xi_huan_xin_xi('')
  return bu_xi_huan_xin_xi
}
