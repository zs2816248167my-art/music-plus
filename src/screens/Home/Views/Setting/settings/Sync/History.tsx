import { memo, useRef, useState, useCallback, useImperativeHandle, forwardRef } from 'react'
import { View, TouchableOpacity, ScrollView } from 'react-native'
// import { gzip, ungzip } from 'pako'
import { Icon } from '@/components/common/Icon'

import Button from '../../components/Button'
import { getSyncHostHistory, removeSyncHostHistory, setSyncHost } from '@/plugins/sync/data'
import Popup, { type PopupType } from '@/components/common/Popup'
import { BorderWidths } from '@/theme'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { createStyle } from '@/utils/tools'

type SyncHistoryItem = Awaited<ReturnType<typeof getSyncHostHistory>>[number]

const HistoryListItem = ({ item: tiao_mu_3, index: suo_yin_4, onRemove: xiang_ying_yi_chu, onSelect: xiang_ying_xuan_ze_2 }: {
  item: SyncHistoryItem
  index: number
  onRemove: (index: number) => void
  onSelect: (index: number) => void
}) => {
  const zhu_ti_2 = useTheme()
  const chu_li_ji_he_zhu_ji = () => {
    xiang_ying_xuan_ze_2(suo_yin_4)
    // setHost({
    //   host: item.host,
    //   port: item.port,
    // })
    // setSyncHost({
    //   host: item.host,
    //   port: item.port,
    // })
  }
  const chu_li_yi_chu_2 = () => {
    xiang_ying_yi_chu(suo_yin_4)
  }

  return (
    <View style={{ ...yang_shi.listItem, borderBottomColor: zhu_ti_2['c-border-background'] }}>
      <TouchableOpacity style={yang_shi.listName} onPress={chu_li_ji_he_zhu_ji}>
        <Text numberOfLines={1}>{tiao_mu_3}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={chu_li_yi_chu_2} style={yang_shi.listBtn}>
        <Icon name="remove" color={zhu_ti_2['c-font-label']} size={12} />
      </TouchableOpacity>
    </View>
  )
}

interface HistoryListProps {
  onSelect: (item: SyncHistoryItem) => void
}
interface HistoryListType {
  show: () => void
}
const HistoryList = forwardRef<HistoryListType, HistoryListProps>(({ onSelect: xiang_ying_xuan_ze }, yin_yong) => {
  const dan_ceng_yin_yong = useRef<PopupType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)
  const [lie_biao, ji_he_lie_biao] = useState<SyncHistoryItem[]>([])
  // const isUnmountedRef = useRef(true)
  const zhu_ti = useTheme()
  const fan_yi_2 = useI18n()

  const chu_li_xian_shi = () => {
    dan_ceng_yin_yong.current?.setVisible(true)
    requestAnimationFrame(() => {
      void getSyncHostHistory().then(li_shi_lie_biao => {
        ji_he_lie_biao([...li_shi_lie_biao])
      })
    })
  }
  useImperativeHandle(yin_yong, () => ({
    show() {
      if (ke_jian) chu_li_xian_shi()
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          chu_li_xian_shi()
        })
      }
    },
  }))

  const chu_li_xuan_ze_2 = useCallback((suo_yin_3: number) => {
    dan_ceng_yin_yong.current?.setVisible(false)
    xiang_ying_xuan_ze(lie_biao[suo_yin_3])
  }, [lie_biao, xiang_ying_xuan_ze])

  const chu_li_yi_chu = useCallback((suo_yin_2: number) => {
    void removeSyncHostHistory(suo_yin_2)
    const xin_lie_biao = [...lie_biao]
    xin_lie_biao.splice(suo_yin_2, 1)
    ji_he_lie_biao(xin_lie_biao)
  }, [lie_biao])


  return (
    ke_jian
      ? (
          <Popup ref={dan_ceng_yin_yong} title={fan_yi_2('setting_sync_history_title')}>
            <ScrollView style={yang_shi.list}>
              {
                lie_biao.length
                  ? lie_biao.map((tiao_mu_2, suo_yin) => (
                      <HistoryListItem
                        item={tiao_mu_2}
                        index={suo_yin}
                        onRemove={chu_li_yi_chu}
                        key={tiao_mu_2}
                        onSelect={chu_li_xuan_ze_2}
                      />
                  ))
                  : <Text style={yang_shi.tipText} color={zhu_ti['c-font-label']}>{fan_yi_2('setting_sync_history_empty')}</Text>
              }
            </ScrollView>
          </Popup>
        )
      : null
  )
})

export default memo(({ setHost: ji_he_zhu_ji }: {
  setHost: (host: string) => void
}) => {
  const fan_yi = useI18n()
  const shi_fou_qi_yong_tong_bu = useSettingValue('sync.enable')
  const lie_biao_yin_yong = useRef<HistoryListType>(null)

  const xian_shi_dan_ceng = () => {
    lie_biao_yin_yong.current?.show()
  }

  const chu_li_xuan_ze = (tiao_mu: SyncHistoryItem) => {
    ji_he_zhu_ji(tiao_mu)
    void setSyncHost(tiao_mu)
  }

  return (
    <>
      <View style={yang_shi.btn}>
        <Button disabled={shi_fou_qi_yong_tong_bu} onPress={xian_shi_dan_ceng}>{fan_yi('setting_sync_history')}</Button>
      </View>
      <HistoryList ref={lie_biao_yin_yong} onSelect={chu_li_xuan_ze} />
    </>
  )
})

const yang_shi = createStyle({
  btn: {
    flexDirection: 'row',
    marginLeft: 25,
    marginBottom: 15,
  },
  tipText: {
    textAlign: 'center',
    marginTop: 15,
  },
  list: {
    flexShrink: 1,
    flexGrow: 0,
    paddingLeft: 15,
    paddingRight: 15,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 8,
    borderBottomWidth: BorderWidths.normal,
  },
  listName: {
    flex: 1,
  },
  listBtn: {
    padding: 5,
  },
})
