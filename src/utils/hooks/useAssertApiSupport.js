import { useGetter } from '@/store'

export default lai_yuan => {
  const bian_liang_support_yin_zhi_zu = useGetter('common', 'supportQualitys')

  return Boolean(bian_liang_support_yin_zhi_zu[lai_yuan])
}
