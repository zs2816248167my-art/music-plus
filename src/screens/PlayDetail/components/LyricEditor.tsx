import { useEffect, useRef, useState } from 'react'
import { TextInput, View } from 'react-native'
import Text from '@/components/common/Text'
import Button from '@/screens/Home/Views/Setting/components/Button'
import { useTheme } from '@/store/theme/hook'
import { usePlayMusicInfo } from '@/store/player/hook'
import playerState from '@/store/player/state'
import { getPlayerLyric } from '@/utils/data'
import { MAX_LYRIC_LENGTH, resetCurrentEditedLyric, saveCurrentEditedLyric } from '@/core/lyricEditor'

export default () => {
  const zhu_ti = useTheme()
  const dang_qian = usePlayMusicInfo()
  const [qu_mu] = useState(() => {
    const shu_zhi_3 = playerState.playMusicInfo.musicInfo
    return shu_zhi_3 && !('progress' in shu_zhi_3) ? shu_zhi_3 : null
  })
  const [xin_xi, ji_he_xin_xi] = useState({ lyric: '', tlyric: '', rlyric: '' })
  const [bian_liang_busy, ji_he_bian_liang_busy] = useState(true)
  const [xiao_xi, ji_he_xiao_xi] = useState('')
  const yi_gua_zai = useRef(true)
  const yi_bian_geng = !qu_mu || dang_qian.musicInfo?.id != qu_mu.id
  useEffect(() => {
    yi_gua_zai.current = true
    if (!qu_mu) { ji_he_bian_liang_busy(false); return }
    void getPlayerLyric(qu_mu).then(shu_zhi_2 => {
      if (!yi_gua_zai.current || playerState.playMusicInfo.musicInfo?.id != qu_mu.id) return
      ji_he_xin_xi({ lyric: shu_zhi_2.lyric.length ? shu_zhi_2.lyric : playerState.musicInfo.lrc ?? '', tlyric: shu_zhi_2.tlyric ?? '', rlyric: shu_zhi_2.rlyric ?? '' })
    }).catch(() => { if (yi_gua_zai.current) ji_he_xiao_xi('歌词读取失败，请返回重试') })
      .finally(() => { if (yi_gua_zai.current) ji_he_bian_liang_busy(false) })
    return () => { yi_gua_zai.current = false }
  }, [qu_mu])
  const bian_liang_commit = async(chong_zhi: boolean) => {
    if (!qu_mu || bian_liang_busy || yi_bian_geng) return
    ji_he_bian_liang_busy(true); ji_he_xiao_xi('')
    try {
      if (chong_zhi) {
        const yuan_shi = await resetCurrentEditedLyric(qu_mu)
        if (yi_gua_zai.current) ji_he_xin_xi({ lyric: yuan_shi.lyric, tlyric: yuan_shi.tlyric ?? '', rlyric: yuan_shi.rlyric ?? '' })
      } else if (!await saveCurrentEditedLyric(qu_mu, xin_xi)) {
        if (yi_gua_zai.current) ji_he_xiao_xi('歌词已保存；歌曲已切换，请重新打开编辑器')
        return
      }
      if (yi_gua_zai.current) ji_he_xiao_xi(chong_zhi ? '已恢复原始歌词' : '歌词已保存，当前播放已更新')
    } catch (cuo_wu: unknown) {
      if (yi_gua_zai.current) ji_he_xiao_xi(cuo_wu instanceof Error ? cuo_wu.message : '保存失败，请重试')
    } finally { if (yi_gua_zai.current) ji_he_bian_liang_busy(false) }
  }
  return <View style={{ paddingVertical: 12, gap: 10 }}>
    <Text size={15}>{qu_mu?.name ?? '没有正在播放的歌曲'}</Text>
    <Text size={12} color={zhu_ti['c-font-label']}>保留 LRC 时间标记，例如 [00:12.34]歌词。修改仅保存在本机，不会改写音乐文件。离开前请保存。</Text>
    {([['lyric', '原文歌词'], ['tlyric', '翻译歌词（可选）'], ['rlyric', '罗马音歌词（可选）']] as const).map(([jian_ming, biao_qian]) => <View key={jian_ming} style={{ gap: 6 }}>
      <Text size={13}>{biao_qian}</Text>
      <TextInput accessibilityLabel={biao_qian} multiline textAlignVertical="top" editable={!bian_liang_busy && !yi_bian_geng} maxLength={MAX_LYRIC_LENGTH}
        value={xin_xi[jian_ming]} onChangeText={wen_ben => { ji_he_xin_xi(shu_zhi => ({ ...shu_zhi, [jian_ming]: wen_ben })) }}
        style={{ minHeight: jian_ming == 'lyric' ? 180 : 90, maxHeight: 300, padding: 12, borderRadius: 6, color: zhu_ti['c-font'], backgroundColor: zhu_ti['c-primary-input-background'], fontSize: 13 }} />
    </View>)}
    <Text size={13}>{yi_bian_geng ? '歌曲已切换，请返回并重新打开编辑器' : xiao_xi}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Button disabled={bian_liang_busy || yi_bian_geng} onPress={() => { void bian_liang_commit(false) }}>{bian_liang_busy ? '处理中…' : '保存歌词'}</Button>
      <Button disabled={bian_liang_busy || yi_bian_geng} onPress={() => { void bian_liang_commit(true) }}>恢复原始歌词</Button>
    </View>
  </View>
}
