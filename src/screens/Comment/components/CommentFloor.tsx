import { memo, useState, useMemo, useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { BorderWidths } from '@/theme'
import { Icon } from '@/components/common/Icon'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { type Comment } from '../utils'
import Text from '@/components/common/Text'
import { scaleSizeW } from '@/utils/pixelRatio'
import { useLayout } from '@/utils/hooks'
import { useI18n } from '@/lang'
import Image from '@/components/common/Image'
import CommentImage from './CommentImage'
import CommentText from './CommentText'
// eslint-disable-next-line @typescript-eslint/no-var-requires
const mo_ren_yong_hu = require('@/resources/images/defaultUser.jpg')

const jian_ju = 16
const tou_xiang_kuan_du = scaleSizeW(44)

const CommentFloor = memo(({ comment: ping_lun, isLast: shi_fou_mo_wei }: {
  comment: Comment
  isLast?: boolean
}) => {
  const zhu_ti = useTheme()
  const [shi_fou_tou_xiang_cuo_wu, ji_he_shi_fou_tou_xiang_cuo_wu] = useState(false)
  const { onLayout: xiang_ying_bu_ju, width: kuan_du } = useLayout()
  const fan_yi = useI18n()

  const chu_li_tou_xiang_cuo_wu = useCallback(() => {
    ji_he_shi_fou_tou_xiang_cuo_wu(true)
  }, [])

  const hui_fu_ping_lun_lie_biao = useMemo(() => {
    if (!ping_lun.reply?.length) return null
    const jie_shu_suo_yin = ping_lun.reply.length - 1
    return (
      <View style={{ ...yang_shi.replyFloor, borderTopColor: zhu_ti['c-list-header-border-bottom'] }}>
        {
          ping_lun.reply.map((xiang, suo_yin_2) => (
            <CommentFloor comment={xiang} isLast={suo_yin_2 === jie_shu_suo_yin} key={`${ping_lun.id}_${xiang.id}`} />
          ))
        }
      </View>
    )

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const yi_dian_zan_ji_shu = useMemo(() => {
    if (ping_lun.likedCount == null) return null
    return (
      <View style={yang_shi.like}>
        <Icon name="thumbs-up" style={{ color: zhu_ti['c-450'] }} size={12} />
        <Text style={yang_shi.likedCount} size={12} color={ zhu_ti['c-450'] }>{ping_lun.likedCount}</Text>
      </View>
    )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <View style={{ ...yang_shi.container, borderBottomColor: zhu_ti['c-list-header-border-bottom'], borderBottomWidth: shi_fou_mo_wei ? 0 : BorderWidths.normal, paddingBottom: shi_fou_mo_wei ? 0 : jian_ju }}>
      <View style={yang_shi.comment}>
        <View>
          <Image
            url={ping_lun.avatar && !shi_fou_tou_xiang_cuo_wu ? ping_lun.avatar : mo_ren_yong_hu}
            onError={chu_li_tou_xiang_cuo_wu}
            style={yang_shi_yuan_shi.avatar} />
        </View>
        <View style={yang_shi.right}>
          <View style={yang_shi.info}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text selectable numberOfLines={1} size={15}>
                {ping_lun.userName}
              </Text>
              <View style={yang_shi.metaInfo}>
                <Text numberOfLines={1} size={12} color={zhu_ti['c-450']}>{ping_lun.timeStr}</Text>
                { ping_lun.location ? <Text numberOfLines={1} style={yang_shi.location} size={12} color={zhu_ti['c-450']}>{fan_yi('location', { location: ping_lun.location })}</Text> : null }
              </View>
            </View>
            {yi_dian_zan_ji_shu}
          </View>
          <CommentText text={ping_lun.text} />
          {
            ping_lun.images?.length
              ? (
                  <View style={yang_shi.images} onLayout={xiang_ying_bu_ju}>
                    {
                      ping_lun.images.map((di_zhi, suo_yin) => <CommentImage key={String(suo_yin)} url={di_zhi} maxWidth={kuan_du} />)
                    }
                  </View>
                )
              : null
          }
        </View>
      </View>
      {hui_fu_ping_lun_lie_biao}
    </View>
  )
})

const yang_shi = createStyle({
  container: {
    flex: 1,
    marginTop: jian_ju,
    paddingBottom: jian_ju,
    borderBottomWidth: BorderWidths.normal,
  },
  comment: {
    flex: 1,
    // backgroundColor: 'rgba(0,0,0,0.1)',
    flexDirection: 'row',
  },
  right: {
    flex: 1,
    paddingLeft: 12,
  },
  info: {
    flex: 1,
    flexDirection: 'row',
    // backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaInfo: {
    marginTop: 4,
    flexDirection: 'row',
  },
  location: {
    marginLeft: 10,
  },
  like: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likedCount: {
    marginLeft: 2,
  },
  images: {
    paddingTop: 5,
    width: '100%',
    flexDirection: 'row',
  },
  replyFloor: {
    marginTop: jian_ju,
    marginLeft: 20,
    borderTopWidth: BorderWidths.normal,
  },
})

const yang_shi_yuan_shi = StyleSheet.create({
  avatar: {
    height: tou_xiang_kuan_du,
    width: tou_xiang_kuan_du,
    borderRadius: tou_xiang_kuan_du / 2,
  },
})

export default CommentFloor
