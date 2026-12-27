import { useWindowSize } from '@/utils/hooks'
import { isHorizontalMode } from '../tools'


export default () => {
  const chuang_kou_da_xiao = useWindowSize()

  return isHorizontalMode(chuang_kou_da_xiao.width, chuang_kou_da_xiao.height)
}
