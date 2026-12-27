import { useRef, useImperativeHandle, forwardRef, useState, useCallback, memo, useEffect } from 'react'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import { FlatList, ScrollView, TouchableOpacity, View, type FlatListProps as _FlatListProps } from 'react-native'
import { scaleSizeH } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'
import { Icon } from '@/components/common/Icon'
import { useHorizontalMode, useUnmounted } from '@/utils/hooks'
import { useI18n } from '@/lang'
import Button from '@/components/common/Button'
import { useSourceListI18n } from '@/components/SourceSelector'
import { searchMusic } from '@/utils/musicSdk'
import { toNewMusicInfo } from '@/utils'
import { handleShowMusicSourceDetail, handleToggleSource } from './listAction'
import { BorderRadius, BorderWidths } from '@/theme'
import playerState from '@/store/player/state'
import { LIST_IDS } from '@/config/constant'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { playNext } from '@/core/player/player'

type FlatListProps = _FlatListProps<LX.Music.MusicInfoOnline>
const tiao_mu_gao_du = scaleSizeH(56)


const Tabs = <T extends LX.OnlineSource>({ list: lie_biao_2, source: lai_yuan_3, onChangeSource: xiang_ying_bian_geng_lai_yuan }: {
  list: T[]
  source: T | ''
  onChangeSource: (source: T) => void
}) => {
  const lie_biao_fan_yi = useSourceListI18n(lie_biao_2)
  const zhu_ti_4 = useTheme()
  const gun_dong_shi_tu_yin_yong = useRef<ScrollView>(null)

  return (
    <ScrollView ref={gun_dong_shi_tu_yin_yong} style={yang_shi.tabContainer} keyboardShouldPersistTaps={'always'} horizontal>
      {
        lie_biao_fan_yi.map(wen_ben_3 => (
          <TouchableOpacity
            style={{ ...yang_shi.tabButton, borderBottomColor: lai_yuan_3 == wen_ben_3.action ? zhu_ti_4['c-primary-background-active'] : 'transparent' }}
            onPress={() => {
              xiang_ying_bian_geng_lai_yuan(wen_ben_3.action as T)
            }}
            key={wen_ben_3.action}
          >
            <Text style={yang_shi.tabButtonText} color={lai_yuan_3 == wen_ben_3.action ? zhu_ti_4['c-primary-font-active'] : zhu_ti_4['c-font']}>{wen_ben_3.label}</Text>
          </TouchableOpacity>
        ))
      }
    </ScrollView>
  )
}

const Empty = ({ loading: jia_zai_zhong, error: cuo_wu, onReload: xiang_ying_chong_zai }: { loading: boolean, error: boolean, onReload: () => void }) => {
  const zhu_ti_3 = useTheme()
  const fan_yi_2 = useI18n()
  const biao_qian = jia_zai_zhong
    ? fan_yi_2('list_loading')
    : cuo_wu
      ? fan_yi_2('list_error')
      : fan_yi_2('no_item')
  return (
    <View style={yang_shi.noitem}>
      {
        cuo_wu ? (
          <Text onPress={xiang_ying_chong_zai} color={zhu_ti_3['c-font-label']}>{biao_qian}</Text>
        ) : (
          <Text color={zhu_ti_3['c-font-label']}>{biao_qian}</Text>
        )
      }
    </View>
  )
}

const ListItem = memo(({ info: xin_xi_3, onPlay: xiang_ying_bo_fang_2, onOpenDetail: xiang_ying_da_kai_xiang_qing }: {
  info: LX.Music.MusicInfoOnline
  onPlay: (info: LX.Music.MusicInfoOnline) => void
  onOpenDetail: (info: LX.Music.MusicInfoOnline) => void
}) => {
  const zhu_ti_2 = useTheme()

  return (
    <View style={{ ...yang_shi.listItem, height: tiao_mu_gao_du }} onStartShouldSetResponder={() => true}>
      {/* <View style={styles.listItemLabel}>
        <Text style={styles.sn} size={13} color={theme['c-300']}>{info.index + 1}</Text>
      </View> */}
      <View style={yang_shi.listItemInfo}>
        <Text color={zhu_ti_2['c-font']} size={14} numberOfLines={1}>{xin_xi_3.name}</Text>
        <View style={yang_shi.listItemAlbum}>
          <Text color={zhu_ti_2['c-font']} size={12} numberOfLines={1}>
            {xin_xi_3.singer}
            {
              xin_xi_3.meta.albumName ? (
                <Text color={zhu_ti_2['c-font-label']} size={12} numberOfLines={1}> ({xin_xi_3.meta.albumName})</Text>
              ) : null
            }
          </Text>
        </View>
      </View>
      <View style={yang_shi.listItemLabel}>
        {/* <Text style={styles.listItemLabelText} size={13} color={theme['c-300']}>{ info.source }</Text> */}
        <Text style={yang_shi.listItemLabelText} size={13} color={zhu_ti_2['c-300']}>{xin_xi_3.interval}</Text>
      </View>
      <View style={yang_shi.listItemBtns}>
        <Button style={yang_shi.listItemBtn} onPress={() => { xiang_ying_da_kai_xiang_qing(xin_xi_3) }}>
          <Icon name="share" style={{ color: zhu_ti_2['c-button-font'] }} size={18} />
        </Button>
        <Button style={yang_shi.listItemBtn} onPress={() => { xiang_ying_bo_fang_2(xin_xi_3) }}>
          <Icon name="play" style={{ color: zhu_ti_2['c-button-font'] }} size={18} />
        </Button>
      </View>
    </View>
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return shang_yi_shu_xing.info === xia_yi_shu_xing.info
})

const List = ({ source: lai_yuan_2, lists: lie_biao_zu_2, onPlay: xiang_ying_bo_fang }: {
  source: LX.OnlineSource | ''
  lists: Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>>
  onPlay: (info: LX.Music.MusicInfoOnline) => void
}) => {
  const [lie_biao, ji_he_lie_biao] = useState<LX.Music.MusicInfoOnline[]>([])
  const shi_fou_shou_ge_yin_yong = useRef(true)
  useEffect(() => {
    if (shi_fou_shou_ge_yin_yong.current) {
      ji_he_lie_biao(lie_biao_zu_2[lai_yuan_2 as LX.OnlineSource] ?? [])
      shi_fou_shou_ge_yin_yong.current = false
      return
    }
    requestAnimationFrame(() => {
      ji_he_lie_biao(lie_biao_zu_2[lai_yuan_2 as LX.OnlineSource] ?? [])
    })
  }, [lie_biao_zu_2, lai_yuan_2])

  const da_kai_xiang_qing = useCallback((yin_yue_xin_xi_4: LX.Music.MusicInfoOnline) => {
    void handleShowMusicSourceDetail(yin_yue_xin_xi_4)
  }, [])

  const xuan_ran_tiao_mu = useCallback(({ item: tiao_mu_2 }: { item: LX.Music.MusicInfoOnline, index: number }) => {
    return <ListItem info={tiao_mu_2} onPlay={xiang_ying_bo_fang} onOpenDetail={da_kai_xiang_qing} />
  }, [xiang_ying_bo_fang, da_kai_xiang_qing])
  const huo_qu_jian = useCallback<NonNullable<FlatListProps['keyExtractor']>>(tiao_mu => tiao_mu.id, [])
  const huo_qu_tiao_mu_bu_ju = useCallback<NonNullable<FlatListProps['getItemLayout']>>((shu_ju, suo_yin) => {
    return { length: tiao_mu_gao_du, offset: tiao_mu_gao_du * suo_yin, index: suo_yin }
  }, [])

  return (
    <FlatList
      style={yang_shi.list}
      maxToRenderPerBatch={4}
      windowSize={8}
      removeClippedSubviews={true}
      initialNumToRender={12}
      data={lie_biao}
      renderItem={xuan_ran_tiao_mu}
      keyExtractor={huo_qu_jian}
      getItemLayout={huo_qu_tiao_mu_bu_ju}
    />
  )
}

const SourceDetail = ({ info: xin_xi_2, onConfirm: xiang_ying_que_ren_2, toggleSource: qie_huan_lai_yuan_2, allowCurrentSource: yun_xu_dang_qian_lai_yuan = false }: { info: LX.Music.MusicInfo, onConfirm: (info: LX.Music.MusicInfoOnline) => void, toggleSource: LX.Music.MusicInfoOnline | null, allowCurrentSource?: boolean }) => {
  const zhu_ti = useTheme()
  const shi_fou_heng_xiang_mo_shi = useHorizontalMode()
  const fan_yi = useI18n()

  return shi_fou_heng_xiang_mo_shi ? (
    <View style={yang_shi.detailContainer}>
      <View style={yang_shi.detailContainerX}>
      <View style={yang_shi.detailInfo}>
        <View style={yang_shi.detailInfoName}>
          <Text style={yang_shi.detailInfoNameText} color={zhu_ti['c-font']} size={13} numberOfLines={2}>
            {xin_xi_2.name}
          </Text>
          <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{xin_xi_2.source}</Text>
          <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{xin_xi_2.interval}</Text>
        </View>
        <View style={yang_shi.listItemAlbum}>
          <Text color={zhu_ti['c-font']} size={12} numberOfLines={1}>
            {xin_xi_2.singer}
            {
              xin_xi_2.meta.albumName ? (
                <Text color={zhu_ti['c-font-label']} size={12} numberOfLines={1}> ({xin_xi_2.meta.albumName})</Text>
              ) : null
            }
          </Text>
        </View>
      </View>
      {
        qie_huan_lai_yuan_2 ? (
          <>
            <Text>→</Text>
            <View style={yang_shi.detailInfo}>
              <View style={yang_shi.detailInfoName}>
                <Text style={yang_shi.detailInfoNameText} color={zhu_ti['c-font']} size={13} numberOfLines={2}>
                  {qie_huan_lai_yuan_2.name}
                </Text>
                <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{qie_huan_lai_yuan_2.source}</Text>
                <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{qie_huan_lai_yuan_2.interval}</Text>
              </View>
              <View style={yang_shi.listItemAlbum}>
                <Text color={zhu_ti['c-font']} size={12} numberOfLines={1}>
                  {qie_huan_lai_yuan_2.singer}
                  {
                    qie_huan_lai_yuan_2.meta.albumName ? (
                      <Text color={zhu_ti['c-font-label']} size={12} numberOfLines={1}> ({qie_huan_lai_yuan_2.meta.albumName})</Text>
                    ) : null
                  }
                </Text>
              </View>
            </View>
          </>
        ) : null
      }
      </View>
      <Button
        onPress={() => {
          xiang_ying_que_ren_2(qie_huan_lai_yuan_2!)
        }}
        style={{ ...yang_shi.button, backgroundColor: zhu_ti['c-button-background'] }}
        disabled={!qie_huan_lai_yuan_2}
      >
        <Text color={zhu_ti['c-button-font']}>{fan_yi('music_toggle__confirm')}</Text>
      </Button>
    </View>
  ) : (
    <View style={yang_shi.detailContainer}>
      <View style={yang_shi.detailContainerY}>
        <View style={yang_shi.detailInfo}>
          <View style={yang_shi.detailInfoName}>
            <Text style={yang_shi.detailInfoNameText} color={zhu_ti['c-font']} size={14} numberOfLines={2}>
              {xin_xi_2.name}
            </Text>
            <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{xin_xi_2.source}</Text>
            <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{xin_xi_2.interval}</Text>
          </View>
          <View style={yang_shi.listItemAlbum}>
            <Text color={zhu_ti['c-font']} size={12} numberOfLines={1}>
              {xin_xi_2.singer}
              {
                xin_xi_2.meta.albumName ? (
                  <Text color={zhu_ti['c-font-label']} size={12} numberOfLines={1}> ({xin_xi_2.meta.albumName})</Text>
                ) : null
              }
            </Text>
          </View>
        </View>
        {
          qie_huan_lai_yuan_2 ? (
            <>
              <Text>↓</Text>
              <View style={yang_shi.detailInfo}>
                <View style={yang_shi.detailInfoName}>
                  <Text style={yang_shi.detailInfoNameText} color={zhu_ti['c-font']} size={14} numberOfLines={2}>
                    {qie_huan_lai_yuan_2.name}
                  </Text>
                  <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{qie_huan_lai_yuan_2.source}</Text>
                  <Text style={yang_shi.detailInfoLabelText} size={12} color={zhu_ti['c-primary']}>{qie_huan_lai_yuan_2.interval}</Text>
                </View>
                <View style={yang_shi.listItemAlbum}>
                  <Text color={zhu_ti['c-font']} size={12} numberOfLines={1}>
                    {qie_huan_lai_yuan_2.singer}
                    {
                      qie_huan_lai_yuan_2.meta.albumName ? (
                        <Text color={zhu_ti['c-font-label']} size={12} numberOfLines={1}> ({qie_huan_lai_yuan_2.meta.albumName})</Text>
                      ) : null
                    }
                  </Text>
                </View>
              </View>
            </>
          ) : null
        }
      </View>
      <Button
        onPress={() => {
          xiang_ying_que_ren_2(qie_huan_lai_yuan_2!)
        }}
        style={{ ...yang_shi.button, backgroundColor: zhu_ti['c-button-background'] }}
        disabled={!qie_huan_lai_yuan_2 || (!yun_xu_dang_qian_lai_yuan && qie_huan_lai_yuan_2.id == xin_xi_2.id)}
      >
        <Text color={zhu_ti['c-button-font']}>{fan_yi('music_toggle__confirm')}</Text>
      </Button>
    </View>
  )
}


interface ModalType {
  show: (info: SelectInfo) => void
}
interface Props {
  onConfirm?: (musicInfo: LX.Music.MusicInfoOnline) => Promise<boolean>
  previewOnSelect?: boolean
}
const chu_shi_hua_xin_xi = {}

const Modal = forwardRef<ModalType, Props>(({ onConfirm: xiang_ying_que_ren, previewOnSelect: bian_liang_preview_xiang_ying_xuan_ze = true }, yin_yong_2) => {
  const xin_xi_yin_yong = useRef<SelectInfo>(chu_shi_hua_xin_xi as SelectInfo)
  const [lai_yuan_xin_xi, ji_he_lai_yuan_xin_xi] = useState<{
    sourceInfo: LX.OnlineSource[]
    lists: Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>>
    loading: boolean
    error: boolean
  }>({ sourceInfo: [], lists: {}, loading: false, error: false })
  const [lai_yuan, ji_he_lai_yuan] = useState<LX.OnlineSource | ''>('')
  const dui_hua_kuang_yin_yong = useRef<DialogType>(null)
  const shi_fou_yi_xie_zai_yin_yong = useUnmounted()
  const [qie_huan_lai_yuan, ji_he_qie_huan_lai_yuan] = useState<LX.Music.MusicInfoOnline | null>(null)
  const qing_qiu_ban_ben = useRef(0)

  const chu_li_bo_fang = useCallback((yin_yue_xin_xi_3: LX.Music.MusicInfoOnline) => {
    ji_he_qie_huan_lai_yuan(yin_yue_xin_xi_3)
    if (!bian_liang_preview_xiang_ying_xuan_ze) return
    const shi_fou_bo_fang_zhong = !!playerState.playMusicInfo.musicInfo
    addTempPlayList([{ listId: LIST_IDS.PLAY_LATER, musicInfo: yin_yue_xin_xi_3, isTop: true }])
    if (shi_fou_bo_fang_zhong) void playNext()
  }, [bian_liang_preview_xiang_ying_xuan_ze])

  const jia_zai_shu_ju = useCallback((xuan_ze_xin_xi: SelectInfo = xin_xi_yin_yong.current) => {
    const ban_ben = ++qing_qiu_ban_ben.current
    ji_he_lai_yuan_xin_xi({ sourceInfo: [], lists: {}, loading: true, error: false })
    searchMusic({
      name: xuan_ze_xin_xi.musicInfo.name,
      singer: xuan_ze_xin_xi.musicInfo.singer,
      source: '',
    }).then((jie_guo: Array<{ source: LX.OnlineSource, list: LX.Music.MusicInfoOnline[] }>) => {
      if (shi_fou_yi_xie_zai_yin_yong.current || ban_ben != qing_qiu_ban_ben.current) return
      const biao_qian_zu: LX.OnlineSource[] = []
      const lie_biao_zu: Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>> = {}
      for (const wen_ben_2 of jie_guo) {
        biao_qian_zu.push(wen_ben_2.source)
        lie_biao_zu[wen_ben_2.source] = wen_ben_2.list.map(wen_ben => toNewMusicInfo(wen_ben) as LX.Music.MusicInfoOnline)
      }
      ji_he_lai_yuan_xin_xi({ sourceInfo: biao_qian_zu, lists: lie_biao_zu, loading: false, error: false })
      if (biao_qian_zu.length) ji_he_lai_yuan(biao_qian_zu[0])
    }).catch(() => {
      if (shi_fou_yi_xie_zai_yin_yong.current || ban_ben != qing_qiu_ban_ben.current) return
      ji_he_lai_yuan_xin_xi({ sourceInfo: [], lists: {}, loading: false, error: true })
    })
  }, [shi_fou_yi_xie_zai_yin_yong])
  useImperativeHandle(yin_yong_2, () => ({
    show(xin_xi) {
      xin_xi_yin_yong.current = xin_xi
      ji_he_qie_huan_lai_yuan(null)
      ji_he_lai_yuan('')
      jia_zai_shu_ju(xin_xi)
      requestAnimationFrame(() => {
        dui_hua_kuang_yin_yong.current?.setVisible(true)
      })
    },
  }))

  const que_ren_qie_huan_lai_yuan = useCallback(async(yin_yue_xin_xi_2: LX.Music.MusicInfoOnline) => {
    const shi_fou_guan_bi = xiang_ying_que_ren
      ? await xiang_ying_que_ren(yin_yue_xin_xi_2)
      : await handleToggleSource(xin_xi_yin_yong.current.listId, xin_xi_yin_yong.current.musicInfo, yin_yue_xin_xi_2)
    if (shi_fou_guan_bi) dui_hua_kuang_yin_yong.current?.setVisible(false)
  }, [xiang_ying_que_ren])

  return (
    <Dialog ref={dui_hua_kuang_yin_yong}>
      <View style={yang_shi.container}>
        {
          lai_yuan_xin_xi.sourceInfo.length
            ? (<>
                <Tabs
                  list={lai_yuan_xin_xi.sourceInfo}
                  source={lai_yuan}
                  onChangeSource={ji_he_lai_yuan}
                />
                <List
                  source={lai_yuan}
                  lists={lai_yuan_xin_xi.lists}
                  onPlay={chu_li_bo_fang}
                />
              </>)
            : <Empty loading={lai_yuan_xin_xi.loading} error={lai_yuan_xin_xi.error} onReload={jia_zai_shu_ju} />
        }
        <SourceDetail info={xin_xi_yin_yong.current.musicInfo} onConfirm={que_ren_qie_huan_lai_yuan} toggleSource={qie_huan_lai_yuan} allowCurrentSource={!!xiang_ying_que_ren} />
      </View>
    </Dialog>
  )
})

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo
  listId: string
}
export interface MusicToggleModalType {
  show: (listInfo: SelectInfo) => void
}

export default forwardRef<MusicToggleModalType, Props>((shu_xing, yin_yong) => {
  const yin_yue_tian_jia_dan_chuang_yin_yong = useRef<ModalType>(null)
  const [ke_jian, ji_he_ke_jian] = useState(false)

  useImperativeHandle(yin_yong, () => ({
    show(yin_yue_xin_xi) {
      if (ke_jian) yin_yue_tian_jia_dan_chuang_yin_yong.current?.show(yin_yue_xin_xi)
      else {
        ji_he_ke_jian(true)
        requestAnimationFrame(() => {
          yin_yue_tian_jia_dan_chuang_yin_yong.current?.show(yin_yue_xin_xi)
        })
      }
    },
  }))

  return (
    ke_jian
      ? <Modal ref={yin_yue_tian_jia_dan_chuang_yin_yong} {...shu_xing} />
      : null
  )
})


const yang_shi = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
    width: 600,
    maxWidth: '100%',
  },
  tabContainer: {
    flexGrow: 0,
    flexShrink: 0,
    // paddingLeft: 5,
    // paddingRight: 5,
    paddingVertical: 6,
  },
  tabButton: {
    // height: 38,
    // lineHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 6,
    // width: 80,
    // backgroundColor: 'rgba(0,0,0,0.1)',
    borderBottomWidth: BorderWidths.normal3,
  },
  tabButtonText: {
    // height: 38,
    // lineHeight: 38,
    textAlign: 'center',
    paddingHorizontal: 2,
    paddingVertical: 5,
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
  },
  listItem: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
  },
  // sn: {
  //   width: 38,
  //   // fontSize: 12,
  //   textAlign: 'center',
  //   // backgroundColor: 'rgba(0,0,0,0.2)',
  //   paddingLeft: 3,
  //   paddingRight: 3,
  // },
  listItemInfo: {
    flexGrow: 1,
    flexShrink: 1,
    // backgroundColor: 'rgba(0,0,0,0.2)',
    paddingLeft: 15,
    paddingRight: 5,
  },
  listItemAlbum: {
    flexDirection: 'row',
    marginTop: 3,
  },
  listItemLabel: {
    flex: 0,
  },
  listItemLabelText: {
    paddingHorizontal: 5,
  },
  listItemBtns: {
    flex: 0,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 8,
  },
  listItemBtn: {
    padding: 8,
  },

  detailContainer: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  detailContainerY: {
    flexDirection: 'column',
    flexGrow: 1,
    flexShrink: 1,
    gap: 5,
  },
  detailContainerX: {
    flexDirection: 'row',
    flexGrow: 1,
    flexShrink: 1,
    gap: 5,
    alignItems: 'center',
  },
  detailInfo: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'column',
    // width: '50%',
    justifyContent: 'center',
  },
  detailInfoName: {
    gap: 5,
    flexDirection: 'row',
    flexGrow: 0,
    flexShrink: 1,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  detailInfoNameText: {
    // backgroundColor: 'rgba(0,0,0,0.2)',
    flexShrink: 1,
    flexGrow: 0,
  },
  detailInfoLabelText: {
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  noitem: {
    flexGrow: 1,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    borderRadius: BorderRadius.normal,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
})


