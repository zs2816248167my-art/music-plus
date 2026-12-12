import { DeviceEventEmitter } from 'react-native'
import { getData, saveData, removeData } from '@/plugins/storage'
import { createEmptyFeedbackState, recordFeedbackAction } from '../../../shared/recommendation'
import type { CanonicalTrack, RecommendationFeedbackAction, RecommendationFeedbackState } from '../../../shared/recommendation'

export const RECOMMENDATION_FEEDBACK_STORAGE_KEY = '@musicplus_recommendation_feedback'
export const RECOMMENDATION_FEEDBACK_EVENT = 'lx_recommendationFeedbackUpdated'

const normalizeState = (value: Partial<RecommendationFeedbackState> | null | undefined): RecommendationFeedbackState => {
  const fallback = createEmptyFeedbackState()
  return {
    dislikedTrackIds: Array.isArray(value?.dislikedTrackIds) ? value.dislikedTrackIds.filter(Boolean) : fallback.dislikedTrackIds,
    dislikedArtists: value?.dislikedArtists && typeof value.dislikedArtists === 'object' ? value.dislikedArtists : fallback.dislikedArtists,
    skippedTracks: value?.skippedTracks && typeof value.skippedTracks === 'object' ? value.skippedTracks : fallback.skippedTracks,
    recentImpressions: value?.recentImpressions && typeof value.recentImpressions === 'object' ? value.recentImpressions : fallback.recentImpressions,
    explorationSuccessCount: value?.explorationSuccessCount ?? 0,
    explorationTotalCount: value?.explorationTotalCount ?? 0,
    updatedAt: typeof value?.updatedAt === 'number' ? value.updatedAt : 0,
  }
}

export const getRecommendationFeedback = async(): Promise<RecommendationFeedbackState> => {
  return normalizeState(await getData<RecommendationFeedbackState>(RECOMMENDATION_FEEDBACK_STORAGE_KEY))
}

export const saveRecommendationFeedback = async(state: RecommendationFeedbackState) => {
  const normalized = normalizeState(state)
  await saveData(RECOMMENDATION_FEEDBACK_STORAGE_KEY, normalized)
  DeviceEventEmitter.emit(RECOMMENDATION_FEEDBACK_EVENT, normalized)
  return normalized
}

export const recordRecommendationFeedbackAction = async(action: RecommendationFeedbackAction & { track?: CanonicalTrack | LX.Music.MusicInfo }) => {
  const state = await getRecommendationFeedback()
  const next = recordFeedbackAction(state, {
    ...action,
    track: action.track as CanonicalTrack | undefined,
  })
  return saveRecommendationFeedback(next)
}

export const clearRecommendationFeedback = async() => {
  await removeData(RECOMMENDATION_FEEDBACK_STORAGE_KEY)
  const empty = createEmptyFeedbackState()
  DeviceEventEmitter.emit(RECOMMENDATION_FEEDBACK_EVENT, empty)
  return empty
}
