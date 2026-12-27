import state, { type Source } from './state'

export type Lists = Array<{ source: LX.OnlineSource, list: string[] }>

const ji_he_lie_biao = (lai_yuan_4: LX.OnlineSource, lie_biao_3: string[]): string[] => {
  const chang_du = state.sourceList[lai_yuan_4] = lie_biao_3.slice(0, 20)
  return chang_du
}

const ji_he_lie_biao_zu = (lie_biao_zu: Lists): string[] => {
  let ci_lie_biao_ying_she = new Map<string, number>()
  for (const { source: lai_yuan_3, list: lie_biao_2 } of lie_biao_zu) {
    if (!state.sourceList[lai_yuan_3]?.length) state.sourceList[lai_yuan_3] = lie_biao_2.slice(0, 20)
    for (let tiao_mu_2 of lie_biao_2) {
      tiao_mu_2 = tiao_mu_2.trim()
      ci_lie_biao_ying_she.set(tiao_mu_2, (ci_lie_biao_ying_she.get(tiao_mu_2) ?? 0) + 1)
    }
  }
  const ci_lie_biao_ying_she_shu_zu = Array.from(ci_lie_biao_ying_she)
  ci_lie_biao_ying_she_shu_zu.sort((jia_2, yi_2) => jia_2[0].localeCompare(yi_2[0]))
  ci_lie_biao_ying_she_shu_zu.sort((jia, yi) => yi[1] - jia[1])
  const ci_lie_biao = ci_lie_biao_ying_she_shu_zu.map(tiao_mu => tiao_mu[0])
  return state.sourceList.all = ci_lie_biao.slice(0, state.sources.length * 10)
}


export default {
  setList(lai_yuan_2: Source, lie_biao: string[] | Lists) {
    if (lai_yuan_2 == 'all') {
      return ji_he_lie_biao_zu(lie_biao as Lists)
    }
    return ji_he_lie_biao(lai_yuan_2, lie_biao as string[])
  },
  clearList(lai_yuan: Source) {
    state.sourceList[lai_yuan] = []
  },
}
