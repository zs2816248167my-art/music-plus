import ChoosePath, { type ReadOptions, type ChoosePathType } from '@/components/common/ChoosePath'
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'

export interface FileSelectType {
  show: (options: ReadOptions, onSelect: typeof bian_liang_noop) => void
}
const bian_liang_noop = (lu_jing: string) => {}
export default forwardRef<FileSelectType, {}>((shu_xing, yin_yong) => {
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const xuan_ze_lu_jing_yin_yong = useRef<ChoosePathType>(null)
  const xiang_ying_xuan_ze_yin_yong = useRef<typeof bian_liang_noop>(bian_liang_noop)
  // console.log('render import export')

  useImperativeHandle(yin_yong, () => ({
    show(xuan_xiang, xiang_ying_xuan_ze) {
      xiang_ying_xuan_ze_yin_yong.current = xiang_ying_xuan_ze ?? bian_liang_noop
      if (ke_jian) {
        xuan_ze_lu_jing_yin_yong.current?.show(xuan_xiang)
      } else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          xuan_ze_lu_jing_yin_yong.current?.show(xuan_xiang)
        })
      }
    },
  }))

  return (
    ke_jian
      ? <ChoosePath ref={xuan_ze_lu_jing_yin_yong} onConfirm={xiang_ying_xuan_ze_yin_yong.current} />
      : null
  )
})
