import { memo } from 'react'
import { View, TouchableOpacity } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { type RowInfo, createStyle } from '@/utils/tools'

export interface PathItem {
  name: string
  path: string
  isDir: boolean
  mtime?: Date
  desc?: string
  size?: number
  sizeText?: string
  disabled?: boolean
}

export default memo(({ item: tiao_mu, onPress: xiang_ying_an_xia, rowInfo: hang_xin_xi }: {
  item: PathItem
  onPress: (item: PathItem) => void
  rowInfo: RowInfo
}) => {
  const zhu_ti = useTheme()

  // const moreButtonRef = useRef()
  // const handleShowMenu = useCallback(() => {
  //   if (moreButtonRef.current && moreButtonRef.current.measure) {
  //     moreButtonRef.current.measure((fx, fy, width, height, px, py) => {
  //       // console.log(fx, fy, width, height, px, py)
  //       showMenu(item, index, { x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
  //     })
  //   }
  // }, [item, index, showMenu])

  return (
    <View style={{ ...yang_shi.listItem, width: hang_xin_xi.rowWidth }} onStartShouldSetResponder={() => true}>
      {
        tiao_mu.disabled ? (
          <View style={{ ...yang_shi.listItem, opacity: 0.3 }}>
            <View style={yang_shi.itemInfo}>
              <Text style={yang_shi.listItemTitleText}>{tiao_mu.name}</Text>
              <Text style={yang_shi.listItemDesc} size={12} color={zhu_ti['c-font-label']} numberOfLines={1}>{tiao_mu.mtime ? new Date(tiao_mu.mtime).toLocaleString() : tiao_mu.desc}</Text>
            </View>
            {
              tiao_mu.isDir ? null
                : <Text style={yang_shi.size} size={12} color={zhu_ti['c-font-label']}>{tiao_mu.sizeText}</Text>
            }
          </View>
        ) : (
          <TouchableOpacity style={yang_shi.listItem} onPress={ () => { xiang_ying_an_xia(tiao_mu) } }>
            <View style={yang_shi.itemInfo}>
              <Text style={yang_shi.listItemTitleText}>{tiao_mu.name}</Text>
              <Text style={yang_shi.listItemDesc} size={12} color={zhu_ti['c-font-label']} numberOfLines={1}>{tiao_mu.mtime ? new Date(tiao_mu.mtime).toLocaleString() : tiao_mu.desc}</Text>
            </View>
            {
              tiao_mu.isDir
                ? <Icon name="chevron-right" color={zhu_ti['c-primary-light-100-alpha-600']} size={18} />
                : <Text style={yang_shi.size} size={12} color={zhu_ti['c-font-label']}>{tiao_mu.sizeText}</Text>
            }
          </TouchableOpacity>
        )
      }
    </View>
  )
})

const yang_shi = createStyle({
  listItem: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    paddingLeft: 10,
    paddingRight: 10,
    alignItems: 'center',
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  itemInfo: {
    flexGrow: 1,
    flexShrink: 1,
    paddingTop: 10,
    paddingBottom: 10,
  },
  listItemTitleText: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    // backgroundColor: 'rgba(0,0,0,0.2)',
    flexGrow: 0,
    flexShrink: 1,
  },
  listItemDesc: {
    paddingTop: 2,
  },
  size: {
    alignSelf: 'flex-end',
    marginBottom: 10,
  },
})

