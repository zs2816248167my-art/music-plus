import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import Modal, { type MusicAddModalType as ModalType, type MusicAddModalProps as ModalProps, type SelectInfo } from './MusicAddModal'

export interface MusicAddModalProps {
  onAdded?: ModalProps['onAdded']
}
export interface MusicAddModalType {
  show: (info: SelectInfo) => void
}

export default forwardRef<MusicAddModalType, MusicAddModalProps>(({ onAdded: xiang_ying_yi_tian_jia }, yin_yong) => {
  const yin_yue_tian_jia_dan_chuang_yin_yong = useRef<ModalType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)

  useImperativeHandle(yin_yong, () => ({
    show(lie_biao_xin_xi) {
      if (ke_jian) yin_yue_tian_jia_dan_chuang_yin_yong.current?.show(lie_biao_xin_xi)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          yin_yue_tian_jia_dan_chuang_yin_yong.current?.show(lie_biao_xin_xi)
        })
      }
    },
  }))

  return (
    ke_jian
      ? <Modal ref={yin_yue_tian_jia_dan_chuang_yin_yong} onAdded={xiang_ying_yi_tian_jia} />
      : null
  )
})
