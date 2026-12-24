export interface ListeningClockState {
  listenedSeconds: number
  heardRanges: Array<[number, number]>
  lastPosition: number | null
  lastSampleAt: number | null
}

// 创建新的听歌计时状态基线
export const createListeningClock = (bo_fang_wei_zhi: number, cai_yang_shi_jian: number): ListeningClockState => ({
  listenedSeconds: 0,
  heardRanges: [],
  lastPosition: Number.isFinite(bo_fang_wei_zhi) ? Math.max(0, bo_fang_wei_zhi) : null,
  lastSampleAt: Number.isFinite(cai_yang_shi_jian) ? cai_yang_shi_jian : null,
})

// 重置听歌计时的位置与采样时间基线（用于跳转进度、恢复播放或调整倍速）
export const resetListeningClock = (
  dang_qian_zhuang_tai: ListeningClockState,
  bo_fang_wei_zhi: number,
  cai_yang_shi_jian: number,
): ListeningClockState => ({
  ...dang_qian_zhuang_tai,
  lastPosition: Number.isFinite(bo_fang_wei_zhi) ? Math.max(0, bo_fang_wei_zhi) : null,
  lastSampleAt: Number.isFinite(cai_yang_shi_jian) ? cai_yang_shi_jian : null,
})

// 对当前播放进度进行增量采样，按倍速折算真实收听时长并合并覆盖区间
export const sampleListeningClock = (
  dang_qian_zhuang_tai: ListeningClockState,
  bo_fang_wei_zhi: number,
  cai_yang_shi_jian: number,
  bo_fang_bei_su: number,
  zheng_zai_bo_fang: boolean,
): ListeningClockState => {
  if (!Number.isFinite(bo_fang_wei_zhi) || !Number.isFinite(cai_yang_shi_jian)) return dang_qian_zhuang_tai

  const xia_yi_zhuang_tai = resetListeningClock(dang_qian_zhuang_tai, bo_fang_wei_zhi, cai_yang_shi_jian)
  if (!zheng_zai_bo_fang || dang_qian_zhuang_tai.lastPosition == null || dang_qian_zhuang_tai.lastSampleAt == null) {
    return xia_yi_zhuang_tai
  }

  const jing_guo_miao_shu = Math.max(0, (cai_yang_shi_jian - dang_qian_zhuang_tai.lastSampleAt) / 1000)
  const wei_zhi_zeng_liang = bo_fang_wei_zhi - dang_qian_zhuang_tai.lastPosition
  const you_xiao_bei_su = Number.isFinite(bo_fang_bei_su) && bo_fang_bei_su > 0 ? bo_fang_bei_su : 1
  if (jing_guo_miao_shu <= 0 || wei_zhi_zeng_liang <= 0 || wei_zhi_zeng_liang > jing_guo_miao_shu * you_xiao_bei_su + 2) {
    return xia_yi_zhuang_tai
  }

  return {
    ...xia_yi_zhuang_tai,
    listenedSeconds: dang_qian_zhuang_tai.listenedSeconds + Math.min(jing_guo_miao_shu, wei_zhi_zeng_liang / you_xiao_bei_su),
    heardRanges: he_bing_yi_ting_qu_jian(dang_qian_zhuang_tai.heardRanges, dang_qian_zhuang_tai.lastPosition, bo_fang_wei_zhi),
  }
}

// 计算去重后的歌曲实际收听覆盖总秒数
export const getHeardSeconds = (dang_qian_zhuang_tai: ListeningClockState): number =>
  dang_qian_zhuang_tai.heardRanges.reduce((lei_ji_miao_shu, [qu_jian_qi_dian, qu_jian_zhong_dian]) => lei_ji_miao_shu + qu_jian_zhong_dian - qu_jian_qi_dian, 0)

// 合并重叠或相邻的收听进度区间，防止重复播放同一片段虚增覆盖度
const he_bing_yi_ting_qu_jian = (
  qu_jian_lie_biao: Array<[number, number]>,
  xin_qi_dian: number,
  xin_zhong_dian: number,
): Array<[number, number]> => {
  const yi_he_bing_lie_biao = [...qu_jian_lie_biao]
  let he_bing_qi_dian = xin_qi_dian
  let he_bing_zhong_dian = xin_zhong_dian
  let suo_yin = 0
  while (suo_yin < yi_he_bing_lie_biao.length && yi_he_bing_lie_biao[suo_yin][1] < he_bing_qi_dian) {
    suo_yin += 1
  }
  while (suo_yin < yi_he_bing_lie_biao.length && yi_he_bing_lie_biao[suo_yin][0] <= he_bing_zhong_dian) {
    he_bing_qi_dian = Math.min(he_bing_qi_dian, yi_he_bing_lie_biao[suo_yin][0])
    he_bing_zhong_dian = Math.max(he_bing_zhong_dian, yi_he_bing_lie_biao[suo_yin][1])
    yi_he_bing_lie_biao.splice(suo_yin, 1)
  }
  yi_he_bing_lie_biao.splice(suo_yin, 0, [he_bing_qi_dian, he_bing_zhong_dian])
  return yi_he_bing_lie_biao
}
