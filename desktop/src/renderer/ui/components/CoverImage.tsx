import { Disc3 } from 'lucide-react'
import { memo, useEffect, useState } from 'react'

interface CoverImageProps {
  src?: string
  alt: string
  proxyImage?: (url: string) => Promise<string>
  className?: string
}

const huan_cun_shang_xian = 1000
const dai_li_di_zhi_huan_cun = new Map<string, string>()
const shi_bai_di_zhi_huan_cun = new Set<string>()

const ji_lu_dai_li_huan_cun = (huan_cun_biao: Map<string, string>, yuan_shi_jian: string, dai_li_zhi: string): void => {
  huan_cun_biao.delete(yuan_shi_jian)
  huan_cun_biao.set(yuan_shi_jian, dai_li_zhi)
  while (huan_cun_biao.size > huan_cun_shang_xian) {
    huan_cun_biao.delete(huan_cun_biao.keys().next().value as string)
  }
}

const ji_lu_shi_bai_di_zhi = (tu_pian_di_zhi: string): void => {
  shi_bai_di_zhi_huan_cun.delete(tu_pian_di_zhi)
  shi_bai_di_zhi_huan_cun.add(tu_pian_di_zhi)
  while (shi_bai_di_zhi_huan_cun.size > huan_cun_shang_xian) {
    shi_bai_di_zhi_huan_cun.delete(shi_bai_di_zhi_huan_cun.values().next().value as string)
  }
}

function CoverImage({
  src: tu_pian_yuan_di_zhi,
  alt: ti_dai_wen_ben,
  proxyImage: dai_li_tu_pian,
  className: yang_shi_lei_ming = '',
}: CoverImageProps) {
  const ming_zhong_huan_cun_di_zhi = tu_pian_yuan_di_zhi ? dai_li_di_zhi_huan_cun.get(tu_pian_yuan_di_zhi) : undefined
  const [dang_qian_di_zhi, she_zhi_dang_qian_di_zhi] = useState(ming_zhong_huan_cun_di_zhi ?? tu_pian_yuan_di_zhi)
  const [yi_chang_shi_dai_li, she_zhi_yi_chang_shi_dai_li] = useState(Boolean(ming_zhong_huan_cun_di_zhi))
  const [jia_zai_shi_bai, she_zhi_jia_zai_shi_bai] = useState(
    !tu_pian_yuan_di_zhi || (!ming_zhong_huan_cun_di_zhi && shi_bai_di_zhi_huan_cun.has(tu_pian_yuan_di_zhi)),
  )

  useEffect(() => {
    const huan_cun_di_zhi = tu_pian_yuan_di_zhi ? dai_li_di_zhi_huan_cun.get(tu_pian_yuan_di_zhi) : undefined
    she_zhi_dang_qian_di_zhi(huan_cun_di_zhi ?? tu_pian_yuan_di_zhi)
    she_zhi_yi_chang_shi_dai_li(Boolean(huan_cun_di_zhi))
    she_zhi_jia_zai_shi_bai(!tu_pian_yuan_di_zhi || (!huan_cun_di_zhi && shi_bai_di_zhi_huan_cun.has(tu_pian_yuan_di_zhi)))
  }, [tu_pian_yuan_di_zhi])

  const chu_li_jia_zai_cuo_wu = async () => {
    if (dang_qian_di_zhi && dai_li_tu_pian && !yi_chang_shi_dai_li && !shi_bai_di_zhi_huan_cun.has(dang_qian_di_zhi)) {
      she_zhi_yi_chang_shi_dai_li(true)
      try {
        const dai_li_hou_di_zhi = await dai_li_tu_pian(dang_qian_di_zhi)
        if (dai_li_hou_di_zhi && dai_li_hou_di_zhi !== dang_qian_di_zhi) {
          if (tu_pian_yuan_di_zhi) ji_lu_dai_li_huan_cun(dai_li_di_zhi_huan_cun, tu_pian_yuan_di_zhi, dai_li_hou_di_zhi)
          she_zhi_dang_qian_di_zhi(dai_li_hou_di_zhi)
          return
        }
      } catch {
        // 代理失败时回退到唱片占位图标。
      }
    }
    if (dang_qian_di_zhi) ji_lu_shi_bai_di_zhi(dang_qian_di_zhi)
    if (tu_pian_yuan_di_zhi) ji_lu_shi_bai_di_zhi(tu_pian_yuan_di_zhi)
    she_zhi_jia_zai_shi_bai(true)
  }

  if (jia_zai_shi_bai || !dang_qian_di_zhi) {
    return (
      <div className={`cover-fallback ${yang_shi_lei_ming}`} aria-label={ti_dai_wen_ben}>
        <Disc3 size={22} />
      </div>
    )
  }

  return (
    <img
      className={yang_shi_lei_ming}
      src={dang_qian_di_zhi}
      alt={ti_dai_wen_ben}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => {
        if (tu_pian_yuan_di_zhi && dang_qian_di_zhi && dang_qian_di_zhi !== tu_pian_yuan_di_zhi) {
          ji_lu_dai_li_huan_cun(dai_li_di_zhi_huan_cun, tu_pian_yuan_di_zhi, dang_qian_di_zhi)
        }
      }}
      onError={() => void chu_li_jia_zai_cuo_wu()}
    />
  )
}

export default memo(CoverImage)
