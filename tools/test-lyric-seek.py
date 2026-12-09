"""Native lyric gesture QA using an explicitly labelled Debug fixture; never audio QA.

Requires a freshly built/installed Debug APK and adb device. Preserves orientation;
writes screenshots, UI hierarchy, fixture logs and individual assertion results.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import subprocess
import time
import xml.etree.ElementTree as ET


LYRICS = ['初见星光', '风吹过窗', '沿途微光', '雨落心间', '听见远方', '穿过长夜', '把梦收藏',
          '依然向前', '等风停歇', '天色渐亮', '回望来路', '此刻相逢', '直到黎明']


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--adb', default='adb')
    parser.add_argument('--serial', default='emulator-5554')
    parser.add_argument('--package', default='io.github.musicplus.player')
    parser.add_argument('--output', type=Path, default=Path('build/lyric-seek-qa'))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    prefix = [args.adb, '-s', args.serial]
    target = args.package + '/cn.toside.music.mobile.vinyl.VinylPreviewActivity'
    results: dict[str, object] = {'kind': 'native Debug UI fixture', 'audio_playback_tested': False}
    tree: ET.Element | None = None

    def adb(*command: str) -> str:
        return subprocess.check_output(prefix + list(command), encoding='utf-8', errors='replace', timeout=40).strip()

    def action(name: str) -> None:
        nonlocal tree
        tree = None
        adb('shell', 'am', 'start', '-W', '-n', target, '--es', 'vinyl_action', name)

    def logs() -> str:
        return adb('logcat', '-d', '-v', 'brief', '-s', 'LyricSeekFixture:I', 'LyricRotation:D', '*:S')

    def snapshot() -> dict[str, str]:
        nonlocal tree
        cached = tree
        action('snapshot')
        tree = cached  # Logging alone does not invalidate the UI hierarchy or restart browse time.
        rows = [line for line in logs().splitlines() if 'audio=false action=snapshot ' in line]
        assert rows, 'Missing Debug fixture snapshot; install the current Debug APK'
        return dict(re.findall(r'(\w+)=([^\s]+)', rows[-1]))

    def nodes(refresh: bool = False) -> list[ET.Element]:
        nonlocal tree
        if tree is None or refresh:
            adb('shell', 'uiautomator', 'dump', '/sdcard/musicplus-lyric-seek.xml')
            xml = adb('shell', 'cat', '/sdcard/musicplus-lyric-seek.xml')
            (args.output / 'last-window.xml').write_text(xml, encoding='utf-8')
            tree = ET.fromstring(xml)
        return list(tree.iter('node'))

    def find(label: str) -> ET.Element:
        candidates = [node for node in nodes() if node.get('text') == label or node.get('content-desc') == label]
        assert candidates, 'Missing native UI target: ' + label
        # The text leaf is preferable to an enclosing semantic group with the same label.
        return min(candidates, key=lambda node: (bounds(node)[2] - bounds(node)[0]) * (bounds(node)[3] - bounds(node)[1]))

    def bounds(node: ET.Element) -> tuple[int, int, int, int]:
        values = tuple(map(int, re.findall(r'-?\d+', node.get('bounds', ''))))
        assert len(values) == 4 and values[2] > values[0] and values[3] > values[1], node.attrib
        return values

    def tap(label: str) -> None:
        nonlocal tree
        left, top, right, bottom = bounds(find(label))
        adb('shell', 'input', 'tap', str((left + right) // 2), str((top + bottom) // 2))
        tree = None

    def restore_from_blank() -> None:
        nonlocal tree
        left, top, right, bottom = bounds(find('多排歌词区域'))
        # Restore through the existing stage gesture, outside both lyric glyphs
        # and the timestamp/play affordances; no extra visible restore control.
        x, y = left + max(8, (right - left) // 50), (top + bottom) // 2
        adb('shell', 'input', 'tap', str(x), str(y))
        tree = None

    def capture(name: str) -> None:
        png = subprocess.check_output(prefix + ['exec-out', 'screencap', '-p'], timeout=30)
        (args.output / (name + '.png')).write_bytes(png)
        nodes()
        assert tree is not None
        ET.ElementTree(tree).write(args.output / (name + '.xml'), encoding='utf-8')

    def fixture(mode: str = 'multiple') -> None:
        action('fixture-seek-' + mode)
        time.sleep(.75)  # Existing mode crossfade/adjacent-line spring must finish.
        current = snapshot()
        assert current['audio'] == 'false' and current['track'].startswith('lyric-seek-fixture-'), current
        assert current['playing'] == 'false' and current['lyrics'] == 'true', current

    def drag(label: str, direction: int = -1, outside: bool = False, horizontal: bool = False) -> None:
        nonlocal tree
        left, top, right, bottom = bounds(find(label))
        # Fixture lines are short and centered: their center lies inside the glyph bounds.
        x, y = (left + right) // 2, (top + bottom) // 2
        viewport = next((node for node in nodes() if node.get('content-desc') == '多排歌词区域'), None)
        if viewport is not None:
            vl, vt, vr, vb = bounds(viewport)
        else:
            sizes = adb('shell', 'wm', 'size')
            width, height = map(int, re.findall(r'(\d+)x(\d+)', sizes)[-1])
            vl, vt, vr, vb = 0, top - height // 5, width, bottom + height // 5
        if outside:
            # Same height and swipe vector; the side margin is outside every text row.
            x = vl + max(8, (vr - vl) // 50)
        distance = max(40, (vb - vt) // 5)
        end_x = x + (max(40, (vr - vl) // 6) if horizontal else 0)
        end_y = y if horizontal else min(vb - 8, max(vt + 8, y + direction * distance))
        adb('shell', 'input', 'swipe', str(x), str(y), str(end_x), str(end_y), '450')
        tree = None
        results.setdefault('gestures', []).append({'label': label, 'outside': outside,
            'horizontal': horizontal, 'start': [x, y], 'end': [end_x, end_y]})

    def browsing(refresh: bool = False) -> bool:
        return any(node.get('content-desc') == '从这一句播放' for node in nodes(refresh))

    def selected() -> int:
        nodes()
        assert tree is not None
        parents = {child: parent for parent in tree.iter() for child in parent}
        node: ET.Element | None = find('从这一句播放')
        # Compose may export selected/role as separate virtual nodes; use the
        # actual play button's nearest row containing one lyric and its time.
        while node is not None:
            text = '\n'.join(part.get('text', '') + '\n' + part.get('content-desc', '') for part in node.iter('node'))
            indices = [index for index, lyric in enumerate(LYRICS) if lyric in text]
            if len(indices) == 1:
                index = indices[0]
                assert f'{index * 5 // 60:02}:{index * 5 % 60:02}' in text, text
                return index
            node = parents.get(node)
        raise AssertionError('Missing selected lyric and its timestamp')

    def check_seek(name: str, expected: int | None = None) -> None:
        index = selected()
        if expected is not None:
            assert index == expected, (name, index, expected)
        assert not any(node.get('text') == '回到当前歌词' for node in nodes()), 'Browsing must retain the original minimal stage UI'
        # Screenshots provide visual evidence that typography/spacing remain
        # unchanged and that the preview adds no row frame or background.
        capture(name)
        tap('从这一句播放')
        current = snapshot()
        assert int(current['line']) == index and float(current['position']) == index * 5, current
        assert current['playing'] == 'true' and current['lyrics'] == 'true', current
        assert not browsing(), 'Seek must restore automatic following without switching pages'
        results[name] = {'selected_index': index, 'fixture_position_seconds': index * 5, 'passed': True}

    auto = rotation = None
    try:
        assert adb('get-state') == 'device', 'No connected adb device'
        auto = adb('shell', 'settings', 'get', 'system', 'accelerometer_rotation')
        rotation = adb('shell', 'settings', 'get', 'system', 'user_rotation')
        adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0')
        adb('shell', 'settings', 'put', 'system', 'user_rotation', '0')
        adb('shell', 'am', 'start', '-W', '-n', target)
        # Android can show this once when an app first enters immersive mode.
        tutorials = [node for node in nodes() if node.get('text') == 'Got it']
        if tutorials:
            tap('Got it')

        fixture()
        drag(LYRICS[4])
        assert browsing() and selected() != 4, 'Dragging text must browse a different lyric'
        assert float(snapshot()['position']) == 20.0, 'Browsing must not seek before confirmation'
        check_seek('multiple-text-seek')

        fixture()
        before = logs().count('settled pitch=')
        drag(LYRICS[4], outside=True)
        time.sleep(1.5)
        assert not browsing(), 'Same-height text margin must retain spatial rotation'
        turns = [line for line in logs().splitlines() if 'settled pitch=' in line]
        assert len(turns) > before, 'No native rotation evidence; ensure motion/power saving allows it'
        pitch, yaw = map(float, re.search(r'pitch=([-\d.]+) yaw=([-\d.]+)', turns[-1]).groups())
        assert abs(pitch) + abs(yaw) > 1.0, turns[-1]
        capture('outside-text-rotation')
        results['outside_text_rotation'] = {'pitch': pitch, 'yaw': yaw, 'passed': True}

        fixture()
        drag(LYRICS[4], horizontal=True)
        assert browsing() and selected() == 4, 'Horizontal text touch must browse, not rotate'
        restore_from_blank()
        assert not browsing()
        results['horizontal_text_and_blank_restore'] = True

        fixture()
        drag('Listen to the stars')
        assert browsing(), 'Translation text must also start lyric browsing'
        capture('translation-text-browse')
        results['translation_text_browse'] = True

        fixture('single')
        drag(LYRICS[4])
        assert browsing(), 'Single-line lyrics must temporarily expose browsing rows'
        capture('single-line-browse')
        restore_from_blank()
        assert not browsing() and not any(n.get('content-desc') == '多排歌词区域' for n in nodes())
        assert float(snapshot()['position']) == 20.0
        results['single_line_browse_and_restore'] = True

        for mode, index, direction in [('reduced', None, -1), ('start', 0, 1), ('end', len(LYRICS) - 1, -1)]:
            fixture(mode)
            drag(LYRICS[4 if index is None else index], direction)
            assert browsing(), mode + ': dragging text must work even at boundaries/without motion'
            check_seek(mode + '-seek', index)

        fixture()
        drag(LYRICS[4])
        assert browsing()
        time.sleep(5.3)
        assert not browsing(refresh=True), 'Five seconds of inactivity must restore following'
        assert float(snapshot()['position']) == 20.0
        capture('automatic-restore')
        results['automatic_restore_without_seeking'] = True
        results['result'] = 'passed'
    except Exception as error:
        results['result'] = 'failed'
        results['error'] = str(error)
        try:
            capture('failure')
        except (OSError, subprocess.SubprocessError, AssertionError):
            pass
        raise
    finally:
        if auto is not None and rotation is not None:
            for key, value in [('accelerometer_rotation', auto), ('user_rotation', rotation)]:
                adb('shell', 'settings', 'delete' if value == 'null' else 'put', 'system', key,
                    *([] if value == 'null' else [value]))
        try:
            (args.output / 'native-fixture.log').write_text(logs(), encoding='utf-8')
        except (OSError, subprocess.SubprocessError):
            pass
        (args.output / 'results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
