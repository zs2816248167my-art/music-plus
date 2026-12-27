import { compareVer } from '@/utils'

export default (she_zhi: any): Partial<LX.AppSetting> => {
  she_zhi = { ...she_zhi }

  // 迁移 v1 之前的配置
  if (compareVer(she_zhi.version as string, '2.0') < 0) {
    she_zhi['player.startupAutoPlay'] = she_zhi.startupAutoPlay
    she_zhi['player.togglePlayMethod'] = she_zhi.player?.togglePlayMethod
    she_zhi['player.isSavePlayTime'] = she_zhi.player?.isSavePlayTime
    she_zhi['player.cacheSize'] = she_zhi.player?.cacheSize
    she_zhi['player.timeoutExit'] = she_zhi.player?.timeoutExit
    she_zhi['player.timeoutExitPlayed'] = she_zhi.player?.timeoutExitPlayed
    she_zhi['player.isHandleAudioFocus'] = she_zhi.player?.isHandleAudioFocus
    she_zhi['player.isShowLyricTranslation'] = she_zhi.player?.isShowLyricTranslation
    she_zhi['player.isShowLyricRoma'] = she_zhi.player?.isShowLyricRoma
    she_zhi['player.isShowNotificationImage'] = she_zhi.player?.isShowNotificationImage
    she_zhi['player.isS2t'] = she_zhi.player?.isS2t
    she_zhi['playDetail.portrait.style.lrcFontSize'] = she_zhi.player?.portrait?.style?.lrcFontSize
    she_zhi['playDetail.landscape.style.lrcFontSize'] = she_zhi.player?.landscape?.style?.lrcFontSize
    she_zhi['desktopLyric.enable'] = she_zhi.desktopLyric?.enable
    she_zhi['desktopLyric.isLock'] = she_zhi.desktopLyric?.isLock
    she_zhi['desktopLyric.width'] = she_zhi.desktopLyric?.width
    she_zhi['desktopLyric.maxLineNum'] = she_zhi.desktopLyric?.maxLineNum
    she_zhi['desktopLyric.isSingleLine'] = she_zhi.desktopLyric?.isSingleLine
    she_zhi['desktopLyric.showToggleAnima'] = she_zhi.desktopLyric?.showToggleAnima
    she_zhi['desktopLyric.position.x'] = she_zhi.desktopLyric?.position?.x
    she_zhi['desktopLyric.position.y'] = she_zhi.desktopLyric?.position?.y
    she_zhi['desktopLyric.textPosition.x'] = she_zhi.desktopLyric?.textPosition?.x
    she_zhi['desktopLyric.textPosition.y'] = she_zhi.desktopLyric?.textPosition?.y
    she_zhi['desktopLyric.style.fontSize'] = she_zhi.desktopLyric?.style?.fontSize
    she_zhi['desktopLyric.style.opacity'] = she_zhi.desktopLyric?.style?.opacity
    she_zhi['list.isClickPlayList'] = she_zhi.list?.isClickPlayList
    she_zhi['list.addMusicLocationType'] = she_zhi.list?.addMusicLocationType
    she_zhi['common.themeId'] = she_zhi.themeId
    she_zhi['common.isAutoTheme'] = she_zhi.isAutoTheme
    she_zhi['common.langId'] = she_zhi.langId
    she_zhi['common.apiSource'] = she_zhi.apiSource
    she_zhi['common.sourceNameType'] = she_zhi.sourceNameType
    she_zhi['common.shareType'] = she_zhi.shareType
    she_zhi['sync.enable'] = she_zhi.sync?.enable
    she_zhi['theme.id'] = she_zhi.themeId
  }

  return she_zhi
}
