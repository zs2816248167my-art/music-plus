import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { View, PanResponder } from 'react-native'
import { useDrag } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
// import { scaleSizeW } from '@/utils/pixelRatio'
// import { AppColors } from '@/theme'


const DefaultBar = memo(() => {
  const zhu_ti_4 = useTheme()

  return <View style={{
    ...yang_shi.progressBar,
    backgroundColor: zhu_ti_4['c-border-background'],
    position: 'absolute',
    width: '100%',
    left: 0,
    top: 0,
  }}></View>
})

const BufferedBar = memo(({ progress: jin_du_4 }: { progress: number }) => {
  // console.log(bufferedProgress)
  const zhu_ti_3 = useTheme()
  return <View style={{ ...yang_shi.progressBar, backgroundColor: zhu_ti_3['c-primary-light-600-alpha-900'], position: 'absolute', width: `${jin_du_4 * 100}%`, left: 0, top: 0 }}></View>
})

const PreassBar = memo(({ onDragState: xiang_ying_tuo_zhuai_zhuang_tai, setDragProgress: ji_he_tuo_zhuai_jin_du_2, onSetProgress: xiang_ying_ji_he_jin_du_2 }: {
  onDragState: (drag: boolean) => void
  setDragProgress: (progress: number) => void
  onSetProgress: (progress: number) => void
}) => {
  const {
    onLayout: xiang_ying_bu_ju,
    onDragStart: xiang_ying_tuo_zhuai_qi_shi,
    onDragEnd: xiang_ying_tuo_zhuai_jie_shu,
    onDrag: xiang_ying_tuo_zhuai,
  } = useDrag(xiang_ying_ji_he_jin_du_2, xiang_ying_tuo_zhuai_zhuang_tai, ji_he_tuo_zhuai_jin_du_2)
  // const handlePress = useCallback((event: GestureResponderEvent) => {
  //   onPress(event.nativeEvent.locationX)
  // }, [onPress])

  const pan_bian_liang_responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: (bian_liang_evt_4, bian_liang_gesture_zhuang_tai_4) => true,
      onMoveShouldSetPanResponderCapture: (bian_liang_evt_3, bian_liang_gesture_zhuang_tai_3) => true,

      // onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (bian_liang_evt_2, bian_liang_gesture_zhuang_tai_2) => {
        xiang_ying_tuo_zhuai(bian_liang_gesture_zhuang_tai_2.dx)
      },
      onPanResponderGrant: (bian_liang_evt, bian_liang_gesture_zhuang_tai) => {
        // console.log(evt.nativeEvent.locationX, gestureState)
        xiang_ying_tuo_zhuai_qi_shi(bian_liang_gesture_zhuang_tai.dx, bian_liang_evt.nativeEvent.locationX)
      },
      onPanResponderRelease: () => {
        xiang_ying_tuo_zhuai_jie_shu()
      },
      // onPanResponderTerminate: (evt, gestureState) => {
      //   onDragEnd()
      // },
    }),
  ).current

  return <View onLayout={xiang_ying_bu_ju} style={yang_shi.pressBar} {...pan_bian_liang_responder.panHandlers} />
})


export const ProgressPlain = ({ progress: jin_du_3, duration: shi_chang_2, buffered: yi_huan_chong_2, paddingTop: nei_bian_ju_ding_bu_2 }: {
  progress: number
  duration: number
  buffered: number
  paddingTop?: number
}) => {
  // const { progress } = usePlayTimeBuffer()
  const zhu_ti_2 = useTheme()
  // console.log(progress)
  const jin_du_zi_fu_chuan_2: `${number}%` = `${jin_du_3 * 100}%`

  const shi_chang_yin_yong_2 = useRef(shi_chang_2)
  useEffect(() => {
    shi_chang_yin_yong_2.current = shi_chang_2
  }, [shi_chang_2])

  return (
    <View style={{ ...yang_shi.progress, paddingTop: nei_bian_ju_ding_bu_2 }}>
      <View style={{ flex: 1 }}>
        <DefaultBar />
        <BufferedBar progress={yi_huan_chong_2} />
        <View style={{ ...yang_shi.progressBar, backgroundColor: zhu_ti_2['c-primary'], width: jin_du_zi_fu_chuan_2, position: 'absolute', left: 0, top: 0 }} />
      </View>
      <View style={yang_shi.pressBar} />
    </View>
  )
}

const Progress = ({ progress: jin_du_2, duration: shi_chang, buffered: yi_huan_chong, paddingTop: nei_bian_ju_ding_bu }: {
  progress: number
  duration: number
  buffered: number
  paddingTop?: number
}) => {
  // const { progress } = usePlayTimeBuffer()
  const zhu_ti = useTheme()
  const [tuo_zhuai_zhong, ji_he_tuo_zhuai_zhong] = useState(false)
  const [tuo_zhuai_jin_du, ji_he_tuo_zhuai_jin_du] = useState(0)
  // console.log(progress)
  const jin_du_zi_fu_chuan: `${number}%` = `${jin_du_2 * 100}%`

  const shi_chang_yin_yong = useRef(shi_chang)
  useEffect(() => {
    shi_chang_yin_yong.current = shi_chang
  }, [shi_chang])
  const xiang_ying_ji_he_jin_du = useCallback((jin_du: number) => {
    global.app_event.setProgress(jin_du * shi_chang_yin_yong.current)
  }, [])

  return (
    <View style={{ ...yang_shi.progress, paddingTop: nei_bian_ju_ding_bu }}>
      <View style={{ flex: 1 }}>
        <DefaultBar />
        <BufferedBar progress={yi_huan_chong} />
        {
          tuo_zhuai_zhong
            ? (
                <>
                  <View style={{ ...yang_shi.progressBar, backgroundColor: zhu_ti['c-primary-light-200-alpha-900'], width: jin_du_zi_fu_chuan, position: 'absolute', left: 0, top: 0 }} />
                  <View style={{ ...yang_shi.progressBar, backgroundColor: zhu_ti['c-primary-light-100-alpha-800'], width: `${tuo_zhuai_jin_du * 100}%`, position: 'absolute', left: 0, top: 0 }} />
                </>
              ) : (
                <View style={{ ...yang_shi.progressBar, backgroundColor: zhu_ti['c-primary'], width: jin_du_zi_fu_chuan, position: 'absolute', left: 0, top: 0 }} />
              )
        }
      </View>
      <PreassBar onDragState={ji_he_tuo_zhuai_zhong} setDragProgress={ji_he_tuo_zhuai_jin_du} onSetProgress={xiang_ying_ji_he_jin_du} />
      {/* <View style={{ ...styles.progressBar, height: '100%', width: progressStr }}><Pressable style={styles.progressDot}></Pressable></View> */}
    </View>
  )
}


// const progressContentPadding = 9
// const progressHeight = 3
const yang_shi = createStyle({
  progress: {
    flex: 1,
    // backgroundColor: 'rgba(0,0,0,0.2)',
    zIndex: 1,
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  pressBar: {
    position: 'absolute',
    // backgroundColor: 'rgba(0,0,0,0.5)',
    left: 0,
    top: 0,
    // height: progressContentPadding * 2 + progressHeight,
    height: '100%',
    width: '100%',
  },
})

export default Progress
