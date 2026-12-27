import { useState, forwardRef, useImperativeHandle, type Ref } from 'react'
import { FlatList, type FlatListProps } from 'react-native'

// import InsetShadow from 'react-native-inset-shadow'

export type ItemT<T> = FlatListProps<T>['data']

export type ListProps<T> = Pick<FlatListProps<T>,
| 'renderItem'
| 'maxToRenderPerBatch'
| 'windowSize'
| 'initialNumToRender'
| 'keyExtractor'
| 'getItemLayout'
| 'keyboardShouldPersistTaps'
>

export interface ListType<T> {
  setList: (list: T[]) => void
}

const List = <T extends ItemT<T>>(shu_xing: ListProps<T>, yin_yong: Ref<ListType<T>>) => {
  const [lie_biao_2, ji_he_lie_biao] = useState<T[]>([])
  useImperativeHandle(yin_yong, () => ({
    setList(lie_biao) {
      ji_he_lie_biao(lie_biao)
    },
  }))

  return <FlatList removeClippedSubviews={true} keyboardShouldPersistTaps={'always'} {...shu_xing} data={lie_biao_2} />
}

export default forwardRef(List) as
  <M,>(p: ListProps<M> & { ref?: Ref<ListType<M>> }) => JSX.Element | null


