import { useRef, useImperativeHandle, forwardRef, useState } from 'react'
import Modal, { type MusicMultiAddModalType as ModalType, type MusicMultiAddModalProps as ModalProps, type SelectInfo } from './MusicMultiAddModal'

export interface MusicAddModalProps {
  onAdded?: ModalProps['onAdded']
}
export interface MusicMultiAddModalType {
  show: (info: SelectInfo) => void
}

export default forwardRef<MusicMultiAddModalType, MusicAddModalProps>(({ onAdded: xiang_ying_yi_tian_jia }, yin_yong) => {
  const yin_yue_duo_xiang_tian_jia_dan_chuang_yin_yong = useRef<ModalType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)

  useImperativeHandle(yin_yong, () => ({
    show(lie_biao_xin_xi) {
      if (ke_jian) yin_yue_duo_xiang_tian_jia_dan_chuang_yin_yong.current?.show(lie_biao_xin_xi)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          yin_yue_duo_xiang_tian_jia_dan_chuang_yin_yong.current?.show(lie_biao_xin_xi)
        })
      }
    },
  }))

  return (
    ke_jian
      ? <Modal ref={yin_yue_duo_xiang_tian_jia_dan_chuang_yin_yong} onAdded={xiang_ying_yi_tian_jia} />
      : null
  )
})
