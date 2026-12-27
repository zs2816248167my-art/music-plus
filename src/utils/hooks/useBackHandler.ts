import { useEffect } from 'react'
import { BackHandler } from 'react-native'

export function useBackHandler(chu_li_qi: () => boolean) {
  useEffect(() => {
    BackHandler.addEventListener('hardwareBackPress', chu_li_qi)

    return () => {
      BackHandler.removeEventListener('hardwareBackPress', chu_li_qi)
    }
  }, [chu_li_qi])
}
