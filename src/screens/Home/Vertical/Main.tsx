import { useCallback, useEffect, useMemo, useRef, type ComponentRef } from 'react'
import { View } from 'react-native'
import Search from '../Views/Search'
import SongList from '../Views/SongList'
import Mylist from '../Views/Mylist'
import Leaderboard from '../Views/Leaderboard'
import Setting from '../Views/Setting'
import Report from '../Views/Report'
import commonState, { type InitState as CommonState } from '@/store/common/state'
import { createStyle } from '@/utils/tools'
import PagerView, { type PageScrollStateChangedNativeEvent, type PagerViewOnPageSelectedEvent } from 'react-native-pager-view'
import { setNavActiveId } from '@/core/common'
import settingState from '@/store/setting/state'
import { useLazyPage } from './useLazyPage'

const SearchPage = () => {
  const ke_jian_6 = useLazyPage('nav_search')
  return ke_jian_6 ? <Search /> : null
}

const SongListPage = () => {
  const ke_jian_5 = useLazyPage('nav_songlist')
  return ke_jian_5 ? <SongList /> : null
}

const LeaderboardPage = () => {
  const ke_jian_4 = useLazyPage('nav_top')
  return ke_jian_4 ? <Leaderboard /> : null
}

const MylistPage = () => {
  const ke_jian_3 = useLazyPage('nav_love')
  return ke_jian_3 ? <Mylist /> : null
}

const SettingPage = () => {
  const ke_jian_2 = useLazyPage('nav_setting')
  return ke_jian_2 ? <Setting /> : null
}

const ReportPage = () => {
  const ke_jian = useLazyPage('nav_report')
  return ke_jian ? <Report /> : null
}

const shi_tu_ying_she = {
  nav_search: 0,
  nav_songlist: 1,
  nav_top: 2,
  nav_report: 3,
  nav_love: 4,
  nav_setting: 5,
}
const suo_yin_ying_she = [
  'nav_search',
  'nav_songlist',
  'nav_top',
  'nav_report',
  'nav_love',
  'nav_setting',
] as const

const Main = () => {
  const bian_liang_pager_shi_tu_yin_yong = useRef<ComponentRef<typeof PagerView>>(null)
  let ji_huo_suo_yin_yong = useRef(shi_tu_ying_she[commonState.navActiveId])
  // const isScrollingRef = useRef(false)
  // const scrollPositionRef = useRef(-1)

  // const handlePageScroll = useCallback(({ nativeEvent }) => {
  //   console.log(nativeEvent.offset, activeIndexRef.current)
  //   // if (activeIndexRef.current == -1) return
  //   // if (nativeEvent.offset == 0) {
  //   //   isScrollingRef.current = false

  //   //   const index = nativeEvent.position
  //   //   if (activeIndexRef.current == index) return
  //   //   activeIndexRef.current = index
  //   //   setNavActiveIndex(index)
  //   // } else if (!isScrollingRef.current) {
  //   //   isScrollingRef.current = true
  //   // }
  // }, [setNavActiveIndex])

  const xiang_ying_ye_ma_xuan_zhong = useCallback(({ nativeEvent: bian_liang_native_shi_jian_2 }: PagerViewOnPageSelectedEvent) => {
    // console.log(nativeEvent)
    ji_huo_suo_yin_yong.current = bian_liang_native_shi_jian_2.position
    if (ji_huo_suo_yin_yong.current != shi_tu_ying_she[commonState.navActiveId]) {
      setNavActiveId(suo_yin_ying_she[ji_huo_suo_yin_yong.current])
    }
  }, [])

  const xiang_ying_ye_ma_gun_dong = useCallback(({ nativeEvent: bian_liang_native_shi_jian }: PageScrollStateChangedNativeEvent) => {
    // console.log(nativeEvent)
    const bian_liang_idle = bian_liang_native_shi_jian.pageScrollState == 'idle'
    if (global.lx.homePagerIdle != bian_liang_idle) global.lx.homePagerIdle = bian_liang_idle
    // if (nativeEvent.pageScrollState != 'idle') return
    // if (scrollPositionRef.current != commonState.navActiveIndex) {
    //   setNavActiveIndex(scrollPositionRef.current)
    // }
    // if (activeIndexRef.current == -1) return
    // if (nativeEvent.offset == 0) {
    //   isScrollingRef.current = false

    //   const index = nativeEvent.position
    //   if (activeIndexRef.current == index) return
    //   activeIndexRef.current = index
    //   setNavActiveIndex(index)
    // } else if (!isScrollingRef.current) {
    //   isScrollingRef.current = true
    // }
  }, [])

  useEffect(() => {
    const chu_li_geng_xin = (biao_shi: CommonState['navActiveId']) => {
      const suo_yin = shi_tu_ying_she[biao_shi]
      if (ji_huo_suo_yin_yong.current == suo_yin) return
      ji_huo_suo_yin_yong.current = suo_yin
      bian_liang_pager_shi_tu_yin_yong.current?.setPage(suo_yin)
    }
    const chu_li_pei_zhi_geng_xin = (jian_ming_zu: Array<keyof LX.AppSetting>, she_zhi: Partial<LX.AppSetting>) => {
      if (!jian_ming_zu.includes('common.homePageScroll')) return
      bian_liang_pager_shi_tu_yin_yong.current?.setScrollEnabled(she_zhi['common.homePageScroll']!)
    }
    // window.requestAnimationFrame(() => pagerViewRef.current && pagerViewRef.current.setPage(activeIndexRef.current))
    global.state_event.on('navActiveIdUpdated', chu_li_geng_xin)
    global.state_event.on('configUpdated', chu_li_pei_zhi_geng_xin)
    return () => {
      global.state_event.off('navActiveIdUpdated', chu_li_geng_xin)
      global.state_event.off('configUpdated', chu_li_pei_zhi_geng_xin)
    }
  }, [])


  const zu_jian = useMemo(() => (
    <PagerView ref={bian_liang_pager_shi_tu_yin_yong}
      initialPage={ji_huo_suo_yin_yong.current}
      // onPageScroll={handlePageScroll}
      offscreenPageLimit={1}
      onPageSelected={xiang_ying_ye_ma_xuan_zhong}
      onPageScrollStateChanged={xiang_ying_ye_ma_gun_dong}
      scrollEnabled={settingState.setting['common.homePageScroll']}
      style={yang_shi.pagerView}
    >
      <View collapsable={false} key="nav_search" style={yang_shi.pageStyle}>
        <SearchPage />
      </View>
      <View collapsable={false} key="nav_songlist" style={yang_shi.pageStyle}>
        <SongListPage />
      </View>
      <View collapsable={false} key="nav_top" style={yang_shi.pageStyle}>
        <LeaderboardPage />
      </View>
      <View collapsable={false} key="nav_report" style={yang_shi.pageStyle}>
        <ReportPage />
      </View>
      <View collapsable={false} key="nav_love" style={yang_shi.pageStyle}>
        <MylistPage />
      </View>
      <View collapsable={false} key="nav_setting" style={yang_shi.pageStyle}>
        <SettingPage />
      </View>
      {/* <View collapsable={false} key="nav_search" style={styles.pageStyle}>
        <Search />
      </View>
      <View collapsable={false} key="nav_songlist" style={styles.pageStyle}>
        <SongList />
      </View>
      <View collapsable={false} key="nav_top" style={styles.pageStyle}>
        <Leaderboard />
      </View>
      <View collapsable={false} key="nav_love" style={styles.pageStyle}>
        <Mylist />
      </View>
      <View collapsable={false} key="nav_setting" style={styles.pageStyle}>
        <Setting />
      </View> */}
    </PagerView>
  ), [xiang_ying_ye_ma_gun_dong, xiang_ying_ye_ma_xuan_zhong])

  return zu_jian
}

const yang_shi = createStyle({
  pagerView: {
    flex: 1,
    overflow: 'hidden',
  },
  pageStyle: {
    // alignItems: 'center',
    // padding: 20,
  },
})


export default Main

