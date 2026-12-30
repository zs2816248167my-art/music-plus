import { Image, requireNativeComponent, StyleSheet, View, type ViewProps } from 'react-native'

type WallpaperKind = 'image' | 'gif' | 'video'

interface NativeWallpaperProps extends ViewProps {
  path: string
  kind: WallpaperKind
}

const NativeWallpaperView = requireNativeComponent<NativeWallpaperProps>('LXWallpaperView')

export default ({ path: lu_jing, kind: zhong_lei, style: feng_ge }: NativeWallpaperProps) => {
  if (zhong_lei == 'video') {
    return (
      <View style={feng_ge} pointerEvents="none">
        <NativeWallpaperView path={lu_jing} kind={zhong_lei} style={StyleSheet.absoluteFillObject} pointerEvents="none" />
      </View>
    )
  }
  const zi_yuan_zhi = lu_jing.startsWith('/') ? `file://${lu_jing}` : lu_jing
  return (
    <View style={feng_ge} pointerEvents="none">
      <Image source={{ uri: zi_yuan_zhi }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
    </View>
  )
}
