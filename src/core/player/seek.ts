interface SeekDependencies {
  trackId: () => string | null
  seek: (seconds: number) => Promise<void>
  position: () => Promise<number>
  commit: (seconds: number) => void
  failed: (error: unknown) => void
}

/** Serialize native seeks; only the latest request may publish a confirmed position. */
export const createPlaybackSeeker = (yi_lai: SeekDependencies) => {
  let ban_ben_hao = 0
  let yun_xing_zhong = false
  let dai_chu_li: { time: number, id: string, revision: number, onComplete?: () => void } | null = null
  const pai_kong = async() => {
    if (yun_xing_zhong) return
    yun_xing_zhong = true
    try {
      while (dai_chu_li) {
        const qing_qiu = dai_chu_li
        dai_chu_li = null
        if (qing_qiu.id != yi_lai.trackId()) continue
        try {
          await yi_lai.seek(qing_qiu.time)
          const wei_zhi = await yi_lai.position()
          if (qing_qiu.revision == ban_ben_hao && qing_qiu.id == yi_lai.trackId() && Number.isFinite(wei_zhi)) {
            yi_lai.commit(Math.max(0, wei_zhi))
            if (qing_qiu.revision == ban_ben_hao && qing_qiu.id == yi_lai.trackId()) qing_qiu.onComplete?.()
          }
        } catch (cuo_wu) {
          if (qing_qiu.revision != ban_ben_hao || qing_qiu.id != yi_lai.trackId()) continue
          yi_lai.failed(cuo_wu)
          // A rejected seek must leave both clocks at the actual audio position.
          const wei_zhi_2 = await yi_lai.position().catch(() => NaN)
          if (qing_qiu.revision == ban_ben_hao && qing_qiu.id == yi_lai.trackId() && Number.isFinite(wei_zhi_2)) {
            yi_lai.commit(Math.max(0, wei_zhi_2))
          }
        }
      }
    } finally { yun_xing_zhong = false }
  }
  return {
    get revision() { return ban_ben_hao },
    get busy() { return yun_xing_zhong || dai_chu_li != null },
    invalidate() { ban_ben_hao++; dai_chu_li = null },
    request(shi_jian: number, jian_ting_wan_cheng?: () => void) {
      const biao_shi_biao_shi = yi_lai.trackId()
      if (!biao_shi_biao_shi || !Number.isFinite(shi_jian)) return
      dai_chu_li = { time: Math.max(0, shi_jian), id: biao_shi_biao_shi, revision: ++ban_ben_hao, onComplete: jian_ting_wan_cheng }
      void pai_kong()
    },
  }
}
