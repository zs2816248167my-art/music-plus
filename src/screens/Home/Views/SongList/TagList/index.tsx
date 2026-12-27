import { useEffect, useRef, useState } from 'react'

import { type Source } from '@/store/songlist/state'
import List, { type ListProps, type ListType } from './List'


export default () => {
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const lie_biao_yin_yong = useRef<ListType>(null)
  // const [info, setInfo] = useState({ souce: 'kw', activeId: '' })


  useEffect(() => {
    let shi_fou_yi_chu_shi_hua = false
    const chu_li_xian_shi = (lai_yuan: Source, biao_shi_2: string) => {
      if (shi_fou_yi_chu_shi_hua) {
        lie_biao_yin_yong.current?.loadTag(lai_yuan, biao_shi_2)
      } else {
        requestAnimationFrame(() => {
          ji_he_ke_jian(true)
          requestAnimationFrame(() => {
            lie_biao_yin_yong.current?.loadTag(lai_yuan, biao_shi_2)
          })
        })
        shi_fou_yi_chu_shi_hua = true
      }
    }
    global.app_event.on('showSonglistTagList', chu_li_xian_shi)

    return () => {
      global.app_event.off('showSonglistTagList', chu_li_xian_shi)
    }
  }, [])

  const chu_li_biao_qian_bian_geng: ListProps['onTagChange'] = (ming_cheng, biao_shi) => {
    global.app_event.hideSonglistTagList()
    requestAnimationFrame(() => {
      global.app_event.songlistTagInfoChange(ming_cheng, biao_shi)
    })
  }

  return (
    ke_jian
      ? <List ref={lie_biao_yin_yong} onTagChange={chu_li_biao_qian_bian_geng} />
      : null
  )
}
