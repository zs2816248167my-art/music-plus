import { useLayoutEffect, useRef, useState, type MutableRefObject } from 'react'
import { Keyboard, Modal, TouchableOpacity, View } from 'react-native'
import InlineOptions, { OFFICIAL_PLATFORMS } from '@/components/common/InlineOptions'
import Input from '@/components/common/Input'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { loadPlaylistImport, resolvePlaylistImport } from '@/core/songlistImport'
import { createList } from '@/core/list'
import { toMD5, toast } from '@/utils/tools'
import listState from '@/store/list/state'

const IMPORT_TIMEOUT_MS = 30_000
const SAVE_ERROR = '未能完成保存，歌单可能已创建，请先到「我的歌单」查看'

interface ImportTask {
  controller: AbortController
  deadline: ReturnType<typeof setTimeout> | null
  saving: boolean
}

const clearDeadline = (task: ImportTask) => {
  if (task.deadline == null) return
  clearTimeout(task.deadline)
  task.deadline = null
}

const abortRead = (activeTask: MutableRefObject<ImportTask | null>) => {
  const task = activeTask.current
  if (!task || task.saving) return
  activeTask.current = null
  clearDeadline(task)
  task.controller.abort()
}

const checkDuplicate = (source: 'wy' | 'tx', id: string) => {
  if (listState.userList.some(item => item.source == source && (item.sourceListId == id || item.sourceListId == `${source}__${id}`))) {
    throw new Error('该歌单已在我的歌单中，无需重复导入')
  }
}

export default ({ visible, onClose }: { visible: boolean, onClose: () => void }) => {
  const theme = useTheme()
  const [link, setLink] = useState('')
  const [source, setSource] = useState<'wy' | 'tx'>('wy')
  const [phase, setPhase] = useState<'idle' | 'reading' | 'saving'>('idle')
  const [error, setError] = useState('')
  const activeTask = useRef<ImportTask | null>(null)
  const open = useRef(false)
  const mounted = useRef(false)

  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useLayoutEffect(() => {
    open.current = visible
    if (visible) {
      setPhase(activeTask.current?.saving ? 'saving' : 'idle')
      setError('')
    }
    return () => {
      open.current = false
      // 关闭只中止读取；同一弹窗重开时，尚未完成的保存仍占用提交锁。
      abortRead(activeTask)
    }
  }, [visible])

  const close = () => {
    if (!open.current) return
    open.current = false
    abortRead(activeTask)
    onClose()
  }

  const importList = async() => {
    const input = link.trim()
    if (!open.current || activeTask.current !== null || !input) return

    const controller = new AbortController()
    const task: ImportTask = { controller, deadline: null, saving: false }
    activeTask.current = task
    const isCurrent = () => activeTask.current === task && !controller.signal.aborted
    setPhase('reading')
    setError('')
    task.deadline = setTimeout(() => {
      if (!isCurrent() || task.saving) return
      // 即使网络层未及时响应中止，也不再等待这次请求。
      abortRead(activeTask)
      setPhase('idle')
      setError('读取歌单超时，请检查网络后重试')
    }, IMPORT_TIMEOUT_MS)

    try {
      Keyboard.dismiss()
      const { source: detected, id } = await resolvePlaylistImport(input, source, controller.signal)
      if (!isCurrent()) return
      checkDuplicate(detected, id)
      const { name, songs } = await loadPlaylistImport(detected, id, controller.signal)
      if (!isCurrent()) return
      checkDuplicate(detected, id)
      const listId = `${detected}_${toMD5(`${detected}__${id}`)}`

      // createList 分两步写入歌单和曲目，调用后无法撤回。
      clearDeadline(task)
      task.saving = true
      setPhase('saving')
      await createList({ id: listId, name, list: songs, source: detected, sourceListId: id })
      if (!isCurrent()) return
      if (mounted.current) setLink('')
      close()
      toast(`已导入 ${songs.length} 首歌曲`)
    } catch (cause: unknown) {
      if (!isCurrent()) return
      if (task.saving) {
        if (open.current) setError(SAVE_ERROR)
        else toast(SAVE_ERROR, 'long')
      } else {
        setError(cause instanceof Error && cause.message.trim() ? cause.message : '无法读取歌单，请稍后重试')
      }
    } finally {
      clearDeadline(task)
      if (activeTask.current === task) {
        activeTask.current = null
        if (mounted.current) setPhase('idle')
      }
    }
  }

  const busy = phase != 'idle'
  const saving = phase == 'saving'
  const submitDisabled = busy || !link.trim()
  const hint = error || (saving ? '正在保存歌单，关闭后仍会继续保存' : busy ? '正在读取歌单，可以取消' : '')

  return <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
    <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: 24 }}>
      <View style={{ borderRadius: 12, backgroundColor: theme['c-content-background'], padding: 20 }}>
        <Text size={20}>导入歌单</Text>
        <Text size={13} color={theme['c-font-label']} style={{ marginVertical: 16 }}>粘贴网易云音乐或 QQ 音乐的歌单分享链接</Text>
        <Input accessibilityLabel="歌单链接" value={link} onChangeText={setLink} editable={!busy} placeholder="输入歌单链接或 ID" style={{ minHeight: 48, borderRadius: 6, backgroundColor: theme['c-primary-input-background'] }} />
        <View pointerEvents={busy ? 'none' : 'auto'} importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}>
          <InlineOptions value={source} options={OFFICIAL_PLATFORMS} onChange={setSource} size={13} />
        </View>
        <Text size={12} color={theme['c-font-label']}>分享链接自动识别平台，输入 ID 时选择平台</Text>
        {hint ? <Text size={13} accessibilityLiveRegion="polite" style={{ marginVertical: 10 }}>{hint}</Text> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TouchableOpacity accessibilityRole="button" onPress={close} style={{ minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' }}>
            <Text>{saving ? '关闭' : '取消'}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={submitDisabled} onPress={() => { void importList() }} style={{ minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', opacity: submitDisabled ? 0.5 : 1 }}>
            <Text>{saving ? '保存中…' : busy ? '读取中…' : '导入'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
}
