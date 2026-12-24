import { getList } from './songlist'
import { getData, saveData } from '@/plugins/storage'
import { log } from '@/utils/log'
import type { ListInfo, Source } from '@/store/songlist/state'

interface Cursor { page: number, maxPage: number }
const cun_chu_jian = '@songlist_discovery_cursor'
let you_biao_jia_zai_ren_wu: Promise<Record<string, Cursor>> | undefined
const du_qu_you_biao_biao = async() => {
  you_biao_jia_zai_ren_wu ??= getData<Record<string, Cursor>>(cun_chu_jian).then(cun_chu_zhi => cun_chu_zhi ?? {}).catch(cuo_wu => {
    log.warn('Read discovery cursor failed', cuo_wu)
    return {}
  })
  return you_biao_jia_zai_ren_wu
}

// 保持界面页码连续，同时让每次新批次从上次展示的源站页之后继续，持久化游标使重开应用也能轮换新歌单。
export const createSonglistDiscovery = () => {
  const pi_ci_zhuang_tai = { qi_shi_ye: 1, shai_xuan_jian: '' }
  let qing_qiu_dai_shu = 0
  return {
    cancel() { qing_qiu_dai_shu++ },
    async load(yin_yuan: Source, biao_qian_biao_shi: string, pai_xu_biao_shi: string, ye_ma: number, shi_fou_shua_xin = false): Promise<ListInfo> {
      const dang_qian_dai_shu = ++qing_qiu_dai_shu
      const shai_xuan_jian = JSON.stringify([yin_yuan, biao_qian_biao_shi, pai_xu_biao_shi])
      const you_biao_biao = await du_qu_you_biao_biao()
      const dang_qian_you_biao = you_biao_biao[shai_xuan_jian]
      let shou_ye_yuan_ye_ma = pi_ci_zhuang_tai.qi_shi_ye
      if (ye_ma == 1) {
        shou_ye_yuan_ye_ma = dang_qian_you_biao && Number.isInteger(dang_qian_you_biao.page) && dang_qian_you_biao.page > 0 && dang_qian_you_biao.page < dang_qian_you_biao.maxPage
          ? dang_qian_you_biao.page + 1
          : 1
      } else if (pi_ci_zhuang_tai.shai_xuan_jian != shai_xuan_jian) throw new Error('Discovery selection changed')
      let yuan_zhan_ye_ma = shou_ye_yuan_ye_ma + ye_ma - 1
      let lie_biao_jie_guo = await getList(yin_yuan, biao_qian_biao_shi, pai_xu_biao_shi, yuan_zhan_ye_ma, shi_fou_shua_xin || ye_ma == 1)
      // 源站总页数可能较上次访问有所减少，若起始偏移为空则回退到第 1 页。
      if (ye_ma == 1 && yuan_zhan_ye_ma > 1 && !lie_biao_jie_guo.list.length) {
        shou_ye_yuan_ye_ma = yuan_zhan_ye_ma = 1
        lie_biao_jie_guo = await getList(yin_yuan, biao_qian_biao_shi, pai_xu_biao_shi, 1, true)
      }
      if (dang_qian_dai_shu == qing_qiu_dai_shu) {
        pi_ci_zhuang_tai.qi_shi_ye = shou_ye_yuan_ye_ma
        pi_ci_zhuang_tai.shai_xuan_jian = shai_xuan_jian
        you_biao_biao[shai_xuan_jian] = { page: yuan_zhan_ye_ma, maxPage: Math.max(1, Math.ceil(lie_biao_jie_guo.total / lie_biao_jie_guo.limit)) }
        void saveData(cun_chu_jian, { ...you_biao_biao }).catch(cuo_wu => { log.warn('Save discovery cursor failed', cuo_wu) })
      }
      return {
        ...lie_biao_jie_guo,
        page: ye_ma,
        total: Math.max(0, lie_biao_jie_guo.total - (shou_ye_yuan_ye_ma - 1) * lie_biao_jie_guo.limit),
      }
    },
  }
}
