import { useEffect, useState, useRef, forwardRef, useImperativeHandle } from 'react'
import { View, ScrollView } from 'react-native'

import { createStyle } from '@/utils/tools'
import TagGroup, { type TagGroupProps } from './TagGroup'
import { useI18n } from '@/lang'
import { type TagInfo, type Source } from '@/store/songlist/state'
import { getTags } from '@/core/songlist'
import Text from '@/components/common/Text'
// import { BorderWidths } from '@/theme'

export interface ListProps {
  onTagChange: TagGroupProps['onTagChange']
}

export interface ListType {
  loadTag: (source: Source, activeId: string) => void
}

export default forwardRef<ListType, ListProps>(({ onTagChange: xiang_ying_biao_qian_bian_geng }, yin_yong) => {
  // const theme = useTheme()
  const [ji_huo_biao_shi, ji_he_ji_huo_biao_shi] = useState('')
  const [lie_biao, ji_he_lie_biao] = useState<TagInfo['tags']>([])
  const fan_yi_2 = useI18n()
  const shang_yi_lai_yuan = useRef('')
  const bian_liang_generation = useRef(0)
  const [cuo_wu, ji_he_cuo_wu] = useState('')

  const shi_fou_yi_xie_zai_yin_yong = useRef(false)
  useEffect(() => {
    shi_fou_yi_xie_zai_yin_yong.current = false
    return () => {
      shi_fou_yi_xie_zai_yin_yong.current = true
    }
  }, [])

  useImperativeHandle(yin_yong, () => ({
    loadTag(lai_yuan, biao_shi) {
      if (biao_shi != ji_huo_biao_shi) ji_he_ji_huo_biao_shi(biao_shi)
      if (lai_yuan != shang_yi_lai_yuan.current) {
        const qing_qiu = ++bian_liang_generation.current
        ji_he_cuo_wu('')
        ji_he_lie_biao([{ name: '', list: [{ name: fan_yi_2('songlist_tag_default'), id: '', parent_id: '', parent_name: '', source: lai_yuan }] }])
        void getTags(lai_yuan).then(biao_qian_xin_xi => {
          if (shi_fou_yi_xie_zai_yin_yong.current || qing_qiu != bian_liang_generation.current) return
          shang_yi_lai_yuan.current = lai_yuan
          ji_he_lie_biao([
            { name: '', list: [{ name: fan_yi_2('songlist_tag_default'), id: '', parent_id: '', parent_name: '', source: lai_yuan }] },
            { name: fan_yi_2('songlist_tag_hot'), list: [...biao_qian_xin_xi.hotTag] },
            ...biao_qian_xin_xi.tags,
          ].filter(fan_yi => fan_yi.list.length))
        }).catch(() => { if (!shi_fou_yi_xie_zai_yin_yong.current && qing_qiu == bian_liang_generation.current) ji_he_cuo_wu('分类加载失败，请关闭分类后重试') })
      }
    },
  }))


  return (
    <ScrollView style={{ flexShrink: 1, flexGrow: 0 }} keyboardShouldPersistTaps={'always'}>
      <View style={yang_shi.tagContainer} onStartShouldSetResponder={() => true}>
        {
          lie_biao.map((lei_xing, suo_yin) => (
            <TagGroup
              key={suo_yin}
              name={lei_xing.name}
              list={lei_xing.list}
              activeId={ji_huo_biao_shi}
              onTagChange={xiang_ying_biao_qian_bian_geng}
            />
          ))
        }
        {
          lie_biao.length == 1
            ? (
                <View style={yang_shi.blankView}>
                  <Text>{cuo_wu || fan_yi_2('list_loading')}</Text>
                </View>
              )
            : null
        }
      </View>
    </ScrollView>
  )
})


const yang_shi = createStyle({
  tagContainer: {
    paddingTop: 15,
    paddingLeft: 15,
    paddingBottom: 15,
  },
  blankView: {
    paddingTop: '15%',
    paddingBottom: '15%',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
