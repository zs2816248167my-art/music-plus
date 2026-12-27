import { DeviceEventEmitter } from 'react-native'
import { getData, saveData, removeData } from '@/plugins/storage'
import { createEmptyFeedbackState, normalizeRecommendationMode, recordFeedbackAction } from '../../../shared/recommendation'
import type { CanonicalTrack, RecommendationFeedbackAction, RecommendationFeedbackState } from '../../../shared/recommendation'

export const RECOMMENDATION_FEEDBACK_STORAGE_KEY = '@musicplus_recommendation_feedback'
export const RECOMMENDATION_FEEDBACK_EVENT = 'lx_recommendationFeedbackUpdated'

const gui_fan_hua_zhuang_tai = (zhi: Partial<RecommendationFeedbackState> | null | undefined): RecommendationFeedbackState => {
  const hou_bei = createEmptyFeedbackState()
  return {
    mode: normalizeRecommendationMode(zhi?.mode ?? hou_bei.mode),
    dislikedTrackIds: Array.isArray(zhi?.dislikedTrackIds) ? zhi.dislikedTrackIds.filter(Boolean) : hou_bei.dislikedTrackIds,
    dislikedArtists: zhi?.dislikedArtists && typeof zhi.dislikedArtists === 'object' ? zhi.dislikedArtists : hou_bei.dislikedArtists,
    skippedTracks: zhi?.skippedTracks && typeof zhi.skippedTracks === 'object' ? zhi.skippedTracks : hou_bei.skippedTracks,
    recentImpressions: zhi?.recentImpressions && typeof zhi.recentImpressions === 'object' ? zhi.recentImpressions : hou_bei.recentImpressions,
    explorationSuccessCount: zhi?.explorationSuccessCount ?? 0,
    explorationTotalCount: zhi?.explorationTotalCount ?? 0,
    updatedAt: typeof zhi?.updatedAt === 'number' ? zhi.updatedAt : 0,
  }
}

export const getRecommendationFeedback = async(): Promise<RecommendationFeedbackState> => {
  return gui_fan_hua_zhuang_tai(await getData<RecommendationFeedbackState>(RECOMMENDATION_FEEDBACK_STORAGE_KEY))
}

export const saveRecommendationFeedback = async(zhuang_tai: RecommendationFeedbackState) => {
  const gui_fan_jie_guo = gui_fan_hua_zhuang_tai(zhuang_tai)
  await saveData(RECOMMENDATION_FEEDBACK_STORAGE_KEY, gui_fan_jie_guo)
  DeviceEventEmitter.emit(RECOMMENDATION_FEEDBACK_EVENT, gui_fan_jie_guo)
  return gui_fan_jie_guo
}

export const recordRecommendationFeedbackAction = async(dong_zuo: RecommendationFeedbackAction & { track?: CanonicalTrack | LX.Music.MusicInfo }) => {
  const zhuang_tai = await getRecommendationFeedback()
  const xia_yi_ge = recordFeedbackAction(zhuang_tai, {
    ...dong_zuo,
    track: dong_zuo.track as CanonicalTrack | undefined,
  })
  return saveRecommendationFeedback(xia_yi_ge)
}

export const clearRecommendationFeedback = async() => {
  await removeData(RECOMMENDATION_FEEDBACK_STORAGE_KEY)
  const kong = createEmptyFeedbackState()
  DeviceEventEmitter.emit(RECOMMENDATION_FEEDBACK_EVENT, kong)
  return kong
}
