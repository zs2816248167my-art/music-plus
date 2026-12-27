import { useHorizontalMode } from '@/utils/hooks'
import Vertical from './Vertical'
import Horizontal from './Horizontal'
// import { AppColors } from '@/theme'

export default () => {
  const shi_fou_heng_xiang_mo_shi = useHorizontalMode()

  return shi_fou_heng_xiang_mo_shi
    ? <Horizontal />
    : <Vertical />
}
