import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

// import TagPopup, { type TagPopupProps, type TagPopupType } from './TagPopup'
import CurrentTagBtn, { type CurrentTagBtnType } from './CurrentTagBtn'
import { type Source } from '@/store/songlist/state'


export interface TagProps {
  onTagChange: (name: string, id: string) => void
  expanded?: boolean
}

export interface TagType {
  setSelectedTagInfo: (source: Source, name: string, activeId: string) => void
}

export default forwardRef<TagType, TagProps>(({ onTagChange: xiang_ying_biao_qian_bian_geng, expanded: bian_liang_expanded = false }, yin_yong) => {
  // console.log('render tag btn')
  const dang_qian_biao_qian_an_niu_yin_yong = useRef<CurrentTagBtnType>(null)
  // const tagPopupRef = useRef<TagPopupType>(null)
  const biao_qian_xin_xi_yin_yong = useRef<{ source: Source, activeId: string }>({ source: 'kw', activeId: '' })

  useEffect(() => {
    const chu_li_bian_geng = (ming_cheng_2: string, biao_shi: string) => {
      xiang_ying_biao_qian_bian_geng(ming_cheng_2, biao_shi)
      biao_qian_xin_xi_yin_yong.current.activeId = biao_shi
      dang_qian_biao_qian_an_niu_yin_yong.current?.setCurrentTagInfo(ming_cheng_2)
    }

    global.app_event.on('songlistTagInfoChange', chu_li_bian_geng)
    return () => {
      global.app_event.off('songlistTagInfoChange', chu_li_bian_geng)
    }
  }, [xiang_ying_biao_qian_bian_geng])

  useImperativeHandle(yin_yong, () => ({
    setSelectedTagInfo(lai_yuan, ming_cheng, ji_huo_biao_shi) {
      biao_qian_xin_xi_yin_yong.current.activeId = ji_huo_biao_shi
      biao_qian_xin_xi_yin_yong.current.source = lai_yuan
      dang_qian_biao_qian_an_niu_yin_yong.current?.setCurrentTagInfo(ming_cheng)
    },
  }))

  const chu_li_xian_shi_lie_biao = () => {
    global.app_event.showSonglistTagList(biao_qian_xin_xi_yin_yong.current.source, biao_qian_xin_xi_yin_yong.current.activeId)
  }

  // const handleChangeTag: TagProps['onTagChange'] = (name, id) => {
  //   tagInfoRef.current.activeId = id
  //   onTagChange(name, id)
  //   currentTagBtnRef.current?.setCurrentTagInfo(name)
  // }

  return <CurrentTagBtn ref={dang_qian_biao_qian_an_niu_yin_yong} onShowList={chu_li_xian_shi_lie_biao} expanded={bian_liang_expanded} />
})
