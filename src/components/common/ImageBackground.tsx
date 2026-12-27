// https://github.com/facebook/react-native/blob/main/packages/react-native/Libraries/Image/ImageBackground.js
/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 * @format
 */

import { forwardRef } from 'react'
import {
  View,
  StyleSheet,
  Image,
} from 'react-native'
import type { ImageBackgroundProps as _ImageBackgroundProps } from 'react-native'


/**
 * Very simple drop-in replacement for <Image> which supports nesting views.
 *
 * ```ReactNativeWebPlayer
 * import { Component } from 'react';
 * import { AppRegistry, View, ImageBackground, Text } from 'react-native';
 *
 * class DisplayAnImageBackground extends Component {
 *   render() {
 *     return (
 *       <ImageBackground
 *         style={{width: 50, height: 50}}
 *         source={{uri: 'https://reactnative.dev/img/opengraph.png'}}
 *       >
 *         <Text>React</Text>
 *       </ImageBackground>
 *     );
 *   }
 * }
 *
 * // App registration and rendering
 * AppRegistry.registerComponent('DisplayAnImageBackground', () => DisplayAnImageBackground);
 * ```
 */

export type ImageBackgroundType = View

export interface ImageBackgroundProps extends Omit<_ImageBackgroundProps, 'source'> {
  source?: _ImageBackgroundProps['source'] | null
}

export default forwardRef<View, ImageBackgroundProps>(({
  children: zi_jie_dian,
  style: feng_ge,
  imageStyle: tu_pian_feng_ge,
  imageRef: tu_pian_yin_yong,
  importantForAccessibility: bian_liang_important_bian_liang_for,
  source: lai_yuan,
  ...shu_xing
}, yin_yong) => {
  const bian_liang_flattened_feng_ge = StyleSheet.flatten(feng_ge)
  return (
    <View
      accessibilityIgnoresInvertColors={true}
      importantForAccessibility={bian_liang_important_bian_liang_for}
      ref={yin_yong}
      style={feng_ge}>
      {
        lai_yuan == null ? null : (
          <Image
            {...shu_xing}
            source={lai_yuan}
            importantForAccessibility={bian_liang_important_bian_liang_for}
            style={[
              StyleSheet.absoluteFill,
              {
                // Temporary Workaround:
                // Current (imperfect yet) implementation of <Image> overwrites width and height styles
                // (which is not quite correct), and these styles conflict with explicitly set styles
                // of <ImageBackground> and with our internal layout model here.
                // So, we have to proxy/reapply these styles explicitly for actual <Image> component.
                // This workaround should be removed after implementing proper support of
                // intrinsic content size of the <Image>.
                width: bian_liang_flattened_feng_ge?.width,
                height: bian_liang_flattened_feng_ge?.height,
              },
              tu_pian_feng_ge,
            ]}
            ref={tu_pian_yin_yong}
          />
        )
      }
      {zi_jie_dian}
    </View>
  )
})

export const prefetch = async(di_zhi: string) => {
  return Image.prefetch(di_zhi)
}
