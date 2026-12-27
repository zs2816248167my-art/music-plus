import { useRef, useImperativeHandle, forwardRef, useState, useCallback, memo, useEffect } from 'react'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import { FlatList, TouchableOpacity, View, type FlatListProps as _FlatListProps } from 'react-native'
import { scaleSizeH } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'
import { type DuplicateMusicItem, filterDuplicateMusic } from './utils'
import { getListMusics, removeListMusics } from '@/core/list'
import { Icon } from '@/components/common/Icon'
import { useUnmounted } from '@/utils/hooks'
import { playList } from '@/core/player/player'
import { useI18n } from '@/lang'
import { handleRemove } from '../MusicList/listAction'
import Button from '@/components/common/Button'

type FlatListProps = _FlatListProps<DuplicateMusicItem>
const tiao_mu_gao_du = scaleSizeH(56)

const Title = ({ title: biao_ti }: {
  title: string
}) => {
  return (
    <Text style={yang_shi.title} size={16}>
      {biao_ti}
    </Text>
  )
}

const Empty = () => {
  const zhu_ti_2 = useTheme()
  const fan_yi = useI18n()

  return (
    <View style={yang_shi.noitem}>
      <Text color={zhu_ti_2['c-font-label']}>{fan_yi('no_item')}</Text>
    </View>
  )
}

const ListItem = memo(({ info: xin_xi_5, index: suo_yin_9, onRemove: xiang_ying_yi_chu, onPlay: xiang_ying_bo_fang, selectedList: xuan_zhong_lie_biao_4, onPress: xiang_ying_an_xia }: {
  info: DuplicateMusicItem
  index: number
  selectedList: DuplicateMusicItem[]
  onPlay: (info: DuplicateMusicItem) => void
  onRemove: (idx: number) => void
  onPress: (info: DuplicateMusicItem) => void
}) => {
  const zhu_ti = useTheme()
  const shi_fou_xuan_zhong = xuan_zhong_lie_biao_4.includes(xin_xi_5)

  return (
    <View style={{ ...yang_shi.listItem, height: tiao_mu_gao_du, backgroundColor: shi_fou_xuan_zhong ? zhu_ti['c-primary-background-hover'] : 'rgba(0,0,0,0)' }} onStartShouldSetResponder={() => true}>
      {/* <View style={styles.listItemLabel}>
        <Text style={styles.sn} size={13} color={theme['c-300']}>{info.index + 1}</Text>
      </View> */}
      <TouchableOpacity style={yang_shi.listItemInfo} onPress={() => { xiang_ying_an_xia(xin_xi_5) }}>
        <Text color={zhu_ti['c-font']} size={14} numberOfLines={1}>{xin_xi_5.musicInfo.name}</Text>
        <View style={yang_shi.listItemAlbum}>
          <Text color={zhu_ti['c-font']} size={12} numberOfLines={1}>
            {xin_xi_5.musicInfo.singer}
            {
              xin_xi_5.musicInfo.meta.albumName ? (
                <Text color={zhu_ti['c-font-label']} size={12} numberOfLines={1}> ({xin_xi_5.musicInfo.meta.albumName})</Text>
              ) : null
            }
          </Text>
        </View>
      </TouchableOpacity>
      <View style={yang_shi.listItemLabel}>
        <Text style={yang_shi.listItemLabelText} size={13} color={zhu_ti['c-300']}>{ xin_xi_5.musicInfo.source }</Text>
        <Text style={yang_shi.listItemLabelText} size={13} color={zhu_ti['c-300']}>{xin_xi_5.musicInfo.interval}</Text>
      </View>
      <View style={yang_shi.listItemBtns}>
        <Button style={yang_shi.listItemBtn} onPress={() => { xiang_ying_bo_fang(xin_xi_5) }}>
          <Icon name="play-outline" style={{ color: zhu_ti['c-button-font'] }} size={18} />
        </Button>
        <Button style={yang_shi.listItemBtn} onPress={() => { xiang_ying_yi_chu(suo_yin_9) }}>
          <Icon name="remove" style={{ color: zhu_ti['c-button-font'] }} size={18} />
        </Button>
      </View>
    </View>
  )
}, (shang_yi_shu_xing, xia_yi_shu_xing) => {
  return shang_yi_shu_xing.info === xia_yi_shu_xing.info &&
  shang_yi_shu_xing.index === xia_yi_shu_xing.index &&
  xia_yi_shu_xing.selectedList.includes(xia_yi_shu_xing.info) == shang_yi_shu_xing.selectedList.includes(xia_yi_shu_xing.info)
})

const chu_li_yi_chu_lie_biao = (lie_biao_5: DuplicateMusicItem[], suo_yin_8: number) => {
  let shang_yi = lie_biao_5[suo_yin_8 - 1]
  let dang_qian = lie_biao_5[suo_yin_8]
  let xia_yi = lie_biao_5[suo_yin_8 + 1]
  let ji_shu = 1
  if (shang_yi?.group != dang_qian.group) {
    if (xia_yi?.group == dang_qian.group && lie_biao_5[suo_yin_8 + 2]?.group != dang_qian.group) {
      ji_shu = 2
    }
  } else if (xia_yi?.group != dang_qian.group) {
    if (shang_yi?.group == dang_qian.group && lie_biao_5[suo_yin_8 - 2]?.group != dang_qian.group) {
      suo_yin_8 -= 1
      ji_shu = 2
    }
  }

  return lie_biao_5.splice(suo_yin_8, ji_shu)
}
const List = ({ listId: lie_biao_shi }: { listId: string }) => {
  const [lie_biao_4, ji_he_lie_biao] = useState<DuplicateMusicItem[]>([])
  const [xuan_zhong_lie_biao_3, ji_he_xuan_zhong_lie_biao] = useState<DuplicateMusicItem[]>([])
  const shu_ju_yin_yong = useRef<[DuplicateMusicItem[], DuplicateMusicItem[]]>([[], []])
  const shi_fou_yi_xie_zai_yin_yong = useUnmounted()

  const chu_li_shai_xuan_lie_biao = useCallback(() => {
    if (shi_fou_yi_xie_zai_yin_yong.current) return
    void getListMusics(lie_biao_shi).then((lie_biao_3) => {
      if (shi_fou_yi_xie_zai_yin_yong.current) return
      void filterDuplicateMusic(lie_biao_3).then((chang_du) => {
        if (shi_fou_yi_xie_zai_yin_yong.current) return
        ji_he_xuan_zhong_lie_biao(shu_ju_yin_yong.current[1] = [])
        ji_he_lie_biao(shu_ju_yin_yong.current[0] = chang_du)
      })
    })
  }, [shi_fou_yi_xie_zai_yin_yong, lie_biao_shi])
  const chu_li_bo_fang = useCallback((xin_xi_4: DuplicateMusicItem) => {
    const { musicInfo: yin_yue_xin_xi } = xin_xi_4
    void getListMusics(lie_biao_shi).then((lie_biao_2) => {
      const suo_yin_7 = lie_biao_2.findIndex(qu_mu_2 => qu_mu_2.id == yin_yue_xin_xi.id)
      if (suo_yin_7 < 0) return
      void playList(lie_biao_shi, suo_yin_7)
    })
  }, [lie_biao_shi])
  const chu_li_yi_chu_an_xia = useCallback((suo_yin_6: number) => {
    const xuan_zhong_lie_biao_2 = shu_ju_yin_yong.current[1]
    const lie_biao = shu_ju_yin_yong.current[0]
    if (xuan_zhong_lie_biao_2.length) {
      handleRemove(lie_biao_shi, lie_biao[suo_yin_6].musicInfo, xuan_zhong_lie_biao_2.map(qu_mu => qu_mu.musicInfo), () => {
        let xin_lie_biao_2 = [...lie_biao]
        for (const tiao_mu_4 of xuan_zhong_lie_biao_2) {
          let suo_yin_5 = xin_lie_biao_2.indexOf(tiao_mu_4)
          if (suo_yin_5 < 0) continue
          chu_li_yi_chu_lie_biao(xin_lie_biao_2, suo_yin_5)
        }
        ji_he_lie_biao(shu_ju_yin_yong.current[0] = xin_lie_biao_2)
        ji_he_xuan_zhong_lie_biao(shu_ju_yin_yong.current[1] = [])
      })
      return
    }
    let xin_lie_biao = [...lie_biao]
    let dang_qian_tiao_mu = lie_biao[suo_yin_6]
    const bian_liang_rm_tiao_mu = chu_li_yi_chu_lie_biao(xin_lie_biao, suo_yin_6)
    let xin_xuan_ze_lie_biao = [...xuan_zhong_lie_biao_2]
    for (const tiao_mu_3 of bian_liang_rm_tiao_mu) {
      let suo_yin_4 = xin_xuan_ze_lie_biao.indexOf(tiao_mu_3)
      if (suo_yin_4 < 0) continue
      xin_xuan_ze_lie_biao.splice(suo_yin_4, 1)
    }
    ji_he_xuan_zhong_lie_biao(shu_ju_yin_yong.current[1] = xin_xuan_ze_lie_biao)

    requestAnimationFrame(() => {
      void removeListMusics(lie_biao_shi, [dang_qian_tiao_mu.musicInfo.id])
    })
    ji_he_lie_biao(shu_ju_yin_yong.current[0] = xin_lie_biao)
  }, [lie_biao_shi])
  const chu_li_xuan_ze = useCallback((xin_xi_3: DuplicateMusicItem) => {
    ji_he_xuan_zhong_lie_biao(xuan_zhong_lie_biao => {
      let shu_liang_lie_biao = [...xuan_zhong_lie_biao]
      let suo_yin_3 = shu_liang_lie_biao.indexOf(xin_xi_3)
      if (suo_yin_3 < 0) shu_liang_lie_biao.push(xin_xi_3)
      else shu_liang_lie_biao.splice(suo_yin_3, 1)
      shu_ju_yin_yong.current[1] = shu_liang_lie_biao
      return shu_liang_lie_biao
    })
  }, [])

  useEffect(chu_li_shai_xuan_lie_biao, [chu_li_shai_xuan_lie_biao])

  const xuan_ran_tiao_mu = useCallback(({ item: tiao_mu_2, index: suo_yin_2 }: { item: DuplicateMusicItem, index: number }) => {
    return <ListItem info={tiao_mu_2} index={suo_yin_2} onPlay={chu_li_bo_fang} onRemove={chu_li_yi_chu_an_xia} selectedList={xuan_zhong_lie_biao_3} onPress={chu_li_xuan_ze} />
  }, [chu_li_bo_fang, chu_li_yi_chu_an_xia, chu_li_xuan_ze, xuan_zhong_lie_biao_3])
  const huo_qu_jian = useCallback<NonNullable<FlatListProps['keyExtractor']>>(tiao_mu => tiao_mu.id, [])
  const huo_qu_tiao_mu_bu_ju = useCallback<NonNullable<FlatListProps['getItemLayout']>>((shu_ju, suo_yin) => {
    return { length: tiao_mu_gao_du, offset: tiao_mu_gao_du * suo_yin, index: suo_yin }
  }, [])

  return (
    lie_biao_4.length ? (
      <FlatList
        style={yang_shi.list}
        maxToRenderPerBatch={4}
        windowSize={8}
        removeClippedSubviews={true}
        initialNumToRender={12}
        data={lie_biao_4}
        renderItem={xuan_ran_tiao_mu}
        keyExtractor={huo_qu_jian}
        getItemLayout={huo_qu_tiao_mu_bu_ju}
      />
    ) : (
      <Empty />
    )
  )
}

export interface ModalType {
  show: (info: LX.List.MyListInfo) => void
}
const chu_shi_hua_xin_xi = {}

const Modal = forwardRef<ModalType, {}>((shu_xing_2, yin_yong_2) => {
  const [xin_xi_2, ji_he_xin_xi] = useState<LX.List.MyListInfo>(chu_shi_hua_xin_xi as LX.List.MyListInfo)
  const dui_hua_kuang_yin_yong = useRef<DialogType>(null)
  useImperativeHandle(yin_yong_2, () => ({
    show(xin_xi) {
      ji_he_xin_xi(xin_xi)

      requestAnimationFrame(() => {
        dui_hua_kuang_yin_yong.current?.setVisible(true)
      })
    },
  }))
  const chu_li_yin_cang = () => {
    requestAnimationFrame(() => {
      const bian_liang_ninfo = { ...xin_xi_2, name: '' }
      ji_he_xin_xi(bian_liang_ninfo as LX.List.MyListInfo)
    })
  }

  return (
    <Dialog ref={dui_hua_kuang_yin_yong} onHide={chu_li_yin_cang}>
      {
        xin_xi_2.name
          ? (<>
              <Title title={xin_xi_2.name} />
              <List listId={xin_xi_2.id} />
            </>)
          : null
      }
    </Dialog>
  )
})

export interface DuplicateMusicType {
  show: (info: LX.List.MyListInfo) => void
}

export default forwardRef<DuplicateMusicType, {}>((shu_xing, yin_yong) => {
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
      ? <Modal ref={yin_yue_tian_jia_dan_chuang_yin_yong} />
      : null
  )
})


const yang_shi = createStyle({
  container: {
    // flexGrow: 1,
  },
  title: {
    textAlign: 'center',
    paddingVertical: 15,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  list: {
    flexGrow: 0,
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
  noitem: {
    paddingVertical: 35,
    alignItems: 'center',
  },
})


