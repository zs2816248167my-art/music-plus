import { forwardRef, type Ref, useImperativeHandle, useMemo, useState } from 'react'
import InlineOptions from '@/components/common/InlineOptions'
import { useI18n } from '@/lang'

import { useSettingValue } from '@/store/setting/hook'

type Sources = Readonly<Array<LX.OnlineSource | 'all'>>

export interface SourceSelectorProps<S extends Sources> {
  fontSize?: number
  center?: boolean
  onSourceChange: (source: S[number]) => void
}

export interface SourceSelectorType<S extends Sources> {
  setSourceList: (list: S, activeSource: S[number]) => void
}

export const useSourceListI18n = (lie_biao_3: Sources) => {
  const lai_yuan_ming_cheng_lei_xing = useSettingValue('common.sourceNameType')
  const fan_yi = useI18n()
  return useMemo(() => {
    return lie_biao_3.map(wen_ben => ({ label: fan_yi(`source_${lai_yuan_ming_cheng_lei_xing}_${wen_ben}`), action: wen_ben }))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lie_biao_3, lai_yuan_ming_cheng_lei_xing, fan_yi])
}

const Component = <S extends Sources>({ fontSize: zi_ti_da_xiao = 13, onSourceChange: xiang_ying_lai_yuan_bian_geng }: SourceSelectorProps<S>, yin_yong: Ref<SourceSelectorType<S>>) => {
  const [lie_biao_2, ji_he_lie_biao] = useState([] as unknown as S)
  const [lai_yuan, ji_he_lai_yuan] = useState<S[number]>('kw')

  useImperativeHandle(yin_yong, () => ({
    setSourceList(lie_biao, ji_huo_lai_yuan) {
      ji_he_lie_biao(lie_biao)
      ji_he_lai_yuan(ji_huo_lai_yuan)
    },
  }), [])

  const lai_yuan_lie_biao_fan_yi = useSourceListI18n(lie_biao_2)

  const chu_li_bian_geng_lai_yuan = (dong_zuo: S[number]) => {
    xiang_ying_lai_yuan_bian_geng(dong_zuo)
    ji_he_lai_yuan(dong_zuo)
  }

  return <InlineOptions value={lai_yuan} options={lai_yuan_lie_biao_fan_yi.map(tiao_mu => ({ value: tiao_mu.action, label: tiao_mu.label }))} onChange={chu_li_bian_geng_lai_yuan} size={zi_ti_da_xiao} />
}

export default forwardRef(Component) as <S extends Sources>(p: SourceSelectorProps<S> & { ref?: Ref<SourceSelectorType<S>> }) => JSX.Element | null
