import { useLrcPlay } from '@/plugins/lyric'
import { useIsPlay, useStatusText } from '@/store/player/hook'
// import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'


export default ({ autoUpdate: zi_dong_geng_xin }: { autoUpdate: boolean }) => {
  const { text: wen_ben } = useLrcPlay(zi_dong_geng_xin)
  const zhuang_tai_wen_ben = useStatusText()
  const shi_fou_bo_fang = useIsPlay()
  // console.log('render status')

  const zhuang_tai = shi_fou_bo_fang ? wen_ben : zhuang_tai_wen_ben

  return <Text numberOfLines={1} size={9}>{zhuang_tai}</Text>
}

// const styles = createStyle({
//   text: {
//     // fontSize: 10,
//     // lineHeight: 18,
//     // height: 18,
//     // height: '100%',
//     // backgroundColor: 'rgba(0,0,0,0.2)',
//   },
// })
