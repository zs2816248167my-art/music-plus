import { useEffect, useState } from 'react'
import state from './state'

export const useVersionInfo = () => {
  const [xin_xi, ji_he_xin_xi] = useState(state.versionInfo)

  useEffect(() => {
    global.state_event.on('versionInfoUpdated', ji_he_xin_xi)
    return () => {
      global.state_event.off('versionInfoUpdated', ji_he_xin_xi)
    }
  }, [])

  return xin_xi
}

export const useVersionDownloadProgressUpdated = () => {
  const [zhuang_tai, ji_he_zhuang_tai] = useState(state.progress)

  useEffect(() => {
    global.state_event.on('versionDownloadProgressUpdated', ji_he_zhuang_tai)
    return () => {
      global.state_event.off('versionDownloadProgressUpdated', ji_he_zhuang_tai)
    }
  }, [])

  return zhuang_tai
}

export const useVersionInfoIgnoreVersionUpdated = () => {
  const [ban_ben, ji_he_ban_ben] = useState(state.ignoreVersion)

  useEffect(() => {
    global.state_event.on('versionInfoIgnoreVersionUpdated', ji_he_ban_ben)
    return () => {
      global.state_event.off('versionInfoIgnoreVersionUpdated', ji_he_ban_ben)
    }
  }, [])

  return ban_ben
}

// export const useActiveListId = () => {
//   const [id, setId] = useState(state.activeListId)

//   useEffect(() => {
//     global.state_event.on('mylistToggled', setId)
//     return () => {
//       global.state_event.off('mylistToggled', setId)
//     }
//   }, [])

//   return id
// }


// export const useMusicList = () => {
//   const [list, setList] = useState<LX.List.ListMusics>([])

//   useEffect(() => {
//     const handleToggle = (activeListId: string) => {
//       void getListMusics(activeListId).then(setList)
//     }
//     const handleChange = (ids: string[]) => {
//       if (!ids.includes(state.activeListId)) return
//       void getListMusics(state.activeListId).then(setList)
//     }
//     global.state_event.on('mylistToggled', handleToggle)
//     global.app_event.on('myListMusicUpdate', handleChange)

//     handleToggle(state.activeListId)

//     return () => {
//       global.state_event.off('mylistToggled', handleToggle)
//       global.app_event.off('myListMusicUpdate', handleChange)
//     }
//   }, [])

//   return list
// }
