import { View } from 'react-native'

import Button from '@/components/common/Button'
import { type TagInfoItem } from '@/store/songlist/state'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'

export interface TagGroupProps {
  name: string
  list: TagInfoItem[]
  onTagChange: (name: string, id: string) => void
  activeId: string
}

export default ({ name: ming_cheng, list: lie_biao, onTagChange: xiang_ying_biao_qian_bian_geng, activeId: ji_huo_biao_shi }: TagGroupProps) => {
  const zhu_ti = useTheme()
  return (
    <View>
      {
        ming_cheng
          ? <Text style={yang_shi.tagTypeTitle} color={zhu_ti['c-font-label']}>{ming_cheng}</Text>
          : null
      }
      <View style={yang_shi.tagTypeList}>
        {lie_biao.map(tiao_mu => (
          ji_huo_biao_shi == tiao_mu.id
            ? (
                <View style={{ ...yang_shi.tagButton, backgroundColor: zhu_ti['c-button-background'] }} key={tiao_mu.id}>
                  <Text style={yang_shi.tagButtonText} color={zhu_ti['c-primary-font-active']}>{tiao_mu.name}</Text>
                </View>
              )
            : (
                <Button
                  style={{ ...yang_shi.tagButton, backgroundColor: zhu_ti['c-button-background'] }}
                  key={tiao_mu.id}
                  onPress={() => { xiang_ying_biao_qian_bian_geng(tiao_mu.name, tiao_mu.id) }}
                >
                  <Text style={yang_shi.tagButtonText} color={zhu_ti['c-font']} >{tiao_mu.name}</Text>
                </Button>
              )

        ))}
      </View>
    </View>
  )
}

const yang_shi = createStyle({
  tagTypeTitle: {
    marginTop: 15,
    marginBottom: 10,
  },
  tagTypeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tagButton: {
    // marginRight: 10,
    borderRadius: 4,
    marginRight: 10,
    marginBottom: 10,
  },
  tagButtonText: {
    fontSize: 13,
    paddingLeft: 12,
    paddingRight: 12,
    paddingTop: 8,
    paddingBottom: 8,
  },
})
