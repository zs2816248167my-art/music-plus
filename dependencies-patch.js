// Compatibility fixes for the Gradle plugin pinned by React Native 0.73.11.
// Keep warnings-as-errors enabled; migrate the affected source APIs instead.
const fs = require('node:fs')
const path = require('node:path')

const pluginRoot = path.join(__dirname, 'node_modules/@react-native/gradle-plugin')
const plugin = require(path.join(pluginRoot, 'package.json'))
if (plugin.version != '0.73.5') throw new Error(`Review Gradle compatibility patches for plugin ${plugin.version}`)

const patches = [
  ['src/main/kotlin/com/facebook/react/ReactPlugin.kt', [
    ['Jvm.current()?.javaVersion?.majorVersion', 'Jvm.current().javaVersion?.majorVersion'],
  ]],
  ['src/main/kotlin/com/facebook/react/tasks/BundleHermesCTask.kt', [
    ['import java.io.File', 'import java.io.File\nimport javax.inject.Inject\nimport org.gradle.process.ExecOperations'],
    ['abstract class BundleHermesCTask : DefaultTask() {', 'abstract class BundleHermesCTask : DefaultTask() {\n\n  @get:Inject abstract val execOperations: ExecOperations'],
    ['    project.exec {', '    execOperations.exec {'],
  ]],
]

for (const [file, replacements] of patches) {
  const target = path.join(pluginRoot, file)
  const original = fs.readFileSync(target, 'utf8')
  let source = original.replaceAll('\r\n', '\n')
  for (const [before, after] of replacements) {
    if (source.includes(after)) continue
    if (!source.includes(before)) throw new Error(`Patch target changed: ${file}`)
    source = source.replace(before, after)
  }
  if (source !== original) fs.writeFileSync(target, source)
  console.log(`Verified Gradle compatibility patch: ${file}`)
}

const navigationPackage = require(path.join(__dirname, 'node_modules/react-native-navigation/package.json'))
if (navigationPackage.version != '7.39.2') throw new Error(`Review Android build tools patch for react-native-navigation ${navigationPackage.version}`)
const navigationBuildFile = path.join(__dirname, 'node_modules/react-native-navigation/lib/android/app/build.gradle')
const originalNavigationBuild = fs.readFileSync(navigationBuildFile, 'utf8')
let navigationBuild = originalNavigationBuild.replaceAll('\r\n', '\n')
const oldBuildTools = 'buildToolsVersion = "34.0.0"'
const projectBuildTools = 'buildToolsVersion = safeExtGet("buildToolsVersion", "35.0.0")'
if (!navigationBuild.includes(projectBuildTools)) {
  if (!navigationBuild.includes(oldBuildTools)) throw new Error('react-native-navigation Android build tools setting changed; review compatibility patch')
  navigationBuild = navigationBuild.replace(oldBuildTools, projectBuildTools)
}
if (navigationBuild !== originalNavigationBuild) fs.writeFileSync(navigationBuildFile, navigationBuild)
console.log('Verified Android build tools compatibility patch: react-native-navigation')

const pagerRoot = path.join(__dirname, 'node_modules/react-native-pager-view')
const pagerPackage = require(path.join(pagerRoot, 'package.json'))
if (pagerPackage.version !== '6.7.1') throw new Error(`Review Android touch patches for react-native-pager-view ${pagerPackage.version}`)
applyPatches(path.join(pagerRoot, 'android/src'), [
  ['main/java/com/reactnativepagerview/NestedScrollableHost.kt', [
    ['import android.view.ViewConfiguration', 'import android.view.ViewConfiguration\nimport android.view.ViewGroup'],
    ['  public var didSetInitialIndex = false', `  public var didSetInitialIndex = false
  var userInputEnabled = true
  private var horizontalChildDragging = false
  private var activePointerId = MotionEvent.INVALID_POINTER_ID`],
    ['    val direction = -delta.sign.toInt()', `    if (!userInputEnabled) return false
    val direction = -delta.sign.toInt()`],
    [`        NativeGestureUtil.notifyNativeGestureStarted(this, e)
        nativeGestureStarted = true

        if (orientation == null) return`, '        if (orientation == null || horizontalChildDragging) return'],
    [`  override fun onTouchEvent(e: MotionEvent): Boolean {
    if (e.actionMasked == MotionEvent.ACTION_UP) {
      if (nativeGestureStarted) {
        NativeGestureUtil.notifyNativeGestureEnded(this, e)
        nativeGestureStarted = false
      }
    }
    return super.onTouchEvent(e)
  }`, `  private fun canScrollAt(group: ViewGroup, touchX: Float, touchY: Float, direction: Int): Boolean {
    for (index in group.childCount - 1 downTo 0) {
      val view = group.getChildAt(index)
      if (view.visibility != View.VISIBLE) continue
      val localX = touchX + group.scrollX - view.x
      val localY = touchY + group.scrollY - view.y
      if (localX < 0 || localY < 0 || localX >= view.width || localY >= view.height) continue
      if (view is ViewGroup && canScrollAt(view, localX, localY, direction)) return true
      if (group !is ViewPager2 && (view !is ViewPager2 || view.isUserInputEnabled) &&
          view.canScrollHorizontally(direction)) return true
    }
    return false
  }

  override fun dispatchTouchEvent(e: MotionEvent): Boolean {
    val pager = child as? ViewPager2
    val action = e.actionMasked
    if (action == MotionEvent.ACTION_DOWN) {
      finishGesture(e)
      activePointerId = e.getPointerId(0)
      initialX = e.x
      initialY = e.y
    } else if (action == MotionEvent.ACTION_POINTER_UP && e.pointerCount > 1) {
      if (e.getPointerId(e.actionIndex) == activePointerId) {
        val nextIndex = if (e.actionIndex == 0) 1 else 0
        activePointerId = e.getPointerId(nextIndex)
        initialX = e.getX(nextIndex)
        initialY = e.getY(nextIndex)
      }
    } else if (action == MotionEvent.ACTION_MOVE && e.pointerCount == 1 && !nativeGestureStarted && !horizontalChildDragging &&
        pager?.orientation == ORIENTATION_HORIZONTAL && pager.scrollState != ViewPager2.SCROLL_STATE_DRAGGING) {
      val pointerIndex = e.findPointerIndex(activePointerId)
      if (pointerIndex >= 0) {
        val dx = e.getX(pointerIndex) - initialX
        val dy = e.getY(pointerIndex) - initialY
        if (dx.absoluteValue > touchSlop && dx.absoluteValue > dy.absoluteValue) {
          val recycler = pager.getChildAt(0) as? ViewGroup
          if (recycler != null && canScrollAt(recycler, initialX - pager.x - recycler.x,
                  initialY - pager.y - recycler.y, -dx.sign.toInt())) {
            horizontalChildDragging = true
            recycler.requestDisallowInterceptTouchEvent(true)
          }
        }
      }
    }

    val handled = super.dispatchTouchEvent(e)
    if (action == MotionEvent.ACTION_MOVE && !nativeGestureStarted && !horizontalChildDragging &&
        pager?.isUserInputEnabled == true && !pager.isFakeDragging &&
        pager.scrollState == ViewPager2.SCROLL_STATE_DRAGGING) {
      nativeGestureStarted = true
      NativeGestureUtil.notifyNativeGestureStarted(this, e)
    } else if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
      finishGesture(e)
    }
    return handled
  }

  private fun finishGesture(event: MotionEvent) {
    horizontalChildDragging = false
    activePointerId = MotionEvent.INVALID_POINTER_ID
    if (nativeGestureStarted) {
      nativeGestureStarted = false
      NativeGestureUtil.notifyNativeGestureEnded(this, event)
    }
  }

  override fun onTouchEvent(e: MotionEvent): Boolean {
    if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) {
      finishGesture(e)
    }
    return super.onTouchEvent(e)
  }

  override fun onDetachedFromWindow() {
    nativeGestureStarted = false
    horizontalChildDragging = false
    activePointerId = MotionEvent.INVALID_POINTER_ID
    super.onDetachedFromWindow()
  }`],
  ]],
  ['main/java/com/reactnativepagerview/PagerViewViewManagerImpl.kt', [
    ['        (parent.adapter as ViewPagerAdapter?)?.addChild(child, index);', `        (parent.adapter as ViewPagerAdapter?)?.addChild(child, index);
        parent.isUserInputEnabled = host.userInputEnabled`],
    ['        getViewPager(host).isUserInputEnabled = value', `        host.userInputEnabled = value
        getViewPager(host).isUserInputEnabled = value`],
  ]],
  ['paper/java/com/reactnativepagerview/PagerViewViewManager.kt', [
    ['view.isUserInputEnabled = args!!.getBoolean(0)', 'PagerViewViewManagerImpl.setScrollEnabled(root, args!!.getBoolean(0))'],
  ]],
])
console.log('Verified Android touch and input patches: react-native-pager-view')

// Keep playback changes reproducible after npm install, rather than editing node_modules only.
const playerRoot = path.join(__dirname, 'node_modules/react-native-track-player/android/src/main/java/com/guichaguri/trackplayer')
const playerPatches = [
  ['service/MusicService.java', [
    ['    Handler handler;', '    Handler handler;\n    private static MusicService activeService;\n\n    /** Stop audio before the Activity tears down React Native or other resources. */\n    public static void stopForAppExit() {\n        if (activeService != null) activeService.stopPlaybackForAppExit();\n    }\n\n    private void stopPlaybackForAppExit() {\n        android.util.Log.d("MusicPlusExit", "Stopping playback at " + android.os.SystemClock.elapsedRealtime());\n        if (manager != null && manager.getPlayback() != null) {\n            manager.getPlayback().setPlayerVolume(0);\n            manager.getPlayback().pause();\n            manager.getPlayback().stop();\n        }\n        destroy();\n        stopForeground(true);\n        stopSelf();\n    }'],
    ['        manager = new MusicManager(this);\n        handler = new Handler();',
      '        if (manager == null) manager = new MusicManager(this);\n        if (handler == null) handler = new Handler();'],
    ['        super.onCreate();\n        String channel', '        super.onCreate();\n        activeService = this;\n        String channel'],
    ['    public void onDestroy() {\n        super.onDestroy();\n\n        destroy();\n        stopForeground(true);\n    }',
      '    public void onDestroy() {\n        if (activeService == this) activeService = null;\n        stopPlaybackForAppExit();\n        super.onDestroy();\n    }'],
    ['    public void onTaskRemoved(Intent rootIntent) {\n        super.onTaskRemoved(rootIntent);\n\n        if (manager == null || manager.shouldStopWithApp()) {\n            if (manager != null && manager.getPlayback() != null) {\n                manager.getPlayback().stop();\n            }\n            destroy();\n            stopSelf();\n        }\n    }',
      '    public void onTaskRemoved(Intent rootIntent) {\n        if (manager == null || manager.shouldStopWithApp()) stopPlaybackForAppExit();\n        super.onTaskRemoved(rootIntent);\n    }'],
  ]],
  ['service/MusicManager.java', [
    ['private boolean stopWithApp = false;', 'private boolean stopWithApp = true;'],
    ['new DefaultRenderersFactory(service)', 'new com.guichaguri.trackplayer.service.player.ReactiveAudio(service)'],
    ['return new LocalPlayback(service, this, player, cacheMaxSize, autoUpdateMetadata);',
      'com.guichaguri.trackplayer.service.player.ReactiveAudio.attach(player);\n        return new LocalPlayback(service, this, player, cacheMaxSize, autoUpdateMetadata);'],
    [`        int minBuffer = (int)Utils.toMillis(options.getDouble("minBuffer", Utils.toSeconds(DEFAULT_MIN_BUFFER_MS)));
        int maxBuffer = (int)Utils.toMillis(options.getDouble("maxBuffer", Utils.toSeconds(DEFAULT_MAX_BUFFER_MS)));
        int playBuffer = (int)Utils.toMillis(options.getDouble("playBuffer", Utils.toSeconds(DEFAULT_BUFFER_FOR_PLAYBACK_MS)));`,
    `        int minBuffer = (int)Math.max(0L, Math.min(60_000L,
                Utils.toMillis(options.getDouble("minBuffer", Utils.toSeconds(DEFAULT_MIN_BUFFER_MS)))));
        int maxBuffer = (int)Math.max(minBuffer, Math.min(60_000L,
                Utils.toMillis(options.getDouble("maxBuffer", Utils.toSeconds(DEFAULT_MAX_BUFFER_MS)))));
        int playBuffer = (int)Math.max(0L, Math.min(minBuffer,
                Utils.toMillis(options.getDouble("playBuffer", Utils.toSeconds(DEFAULT_BUFFER_FOR_PLAYBACK_MS)))));`],
    ['int multiplier = DEFAULT_BUFFER_FOR_PLAYBACK_AFTER_REBUFFER_MS / DEFAULT_BUFFER_FOR_PLAYBACK_MS;',
      'int rebuffer = Math.min(minBuffer, Math.max(playBuffer * 2, 1000));'],
    ['.setBufferDurationsMs(minBuffer, maxBuffer, playBuffer, playBuffer * multiplier)',
      '.setBufferDurationsMs(minBuffer, maxBuffer, playBuffer, rebuffer)'],
  ]],
  ['service/MusicBinder.java', [
    ['bundle.getBoolean("stopWithApp", false)', 'bundle.getBoolean("stopWithApp", true)'],
  ]],
  ['service/player/LocalPlayback.java', [
    ['    public void destroy() {\n        super.destroy();', '    public void destroy() {\n        ReactiveAudio.detach(player);\n        super.destroy();'],
    ['import androidx.media3.common.C;', 'import androidx.annotation.Nullable;\nimport androidx.media3.common.C;\nimport androidx.media3.common.MediaItem;'],
    ['import androidx.media3.datasource.cache.CacheDataSource;\nimport androidx.media3.datasource.cache.CacheSpan;\nimport androidx.media3.datasource.cache.LeastRecentlyUsedCacheEvictor;',
      'import androidx.media3.datasource.cache.CacheDataSource;\nimport androidx.media3.datasource.cache.LeastRecentlyUsedCacheEvictor;'],
    ['import java.util.NavigableSet;', 'import java.util.Map;'],
    ['    private SimpleCache cache;\n    private boolean prepared', `    private SimpleCache cache;
    private PlaybackCache playbackCache;
    private int latestSwitchGeneration = -1;
    private boolean replacingQueue;
    private boolean prepared`],
    ['        super.initialize();\n\n        resetQueue();', '        playbackCache = new PlaybackCache(cache);\n        super.initialize();\n\n        resetQueue();'],
    [`    public void isCached(String url, Promise promise) {
        if (cache == null) {
          promise.resolve(false);
          return;
        }
        NavigableSet<CacheSpan> cachedSpans = cache.getCachedSpans(url);
        promise.resolve(!cachedSpans.isEmpty());
    }`, `    public CacheDataSource.Factory enableCacheOnly() {
        if (cache == null) throw new IllegalStateException("Playback cache is disabled");
        return new CacheDataSource.Factory().setCache(cache)
                .setUpstreamDataSourceFactory(null).setCacheWriteDataSinkFactory(null);
    }

    @Override
    public void prefetchToCache(String url, String cacheKey, long maxBytes, String userAgent,
                                Map<String, String> headers, Promise promise) {
        playbackCache.prefetch(url, cacheKey, maxBytes,
                PlaybackCache.resolveUserAgent(context, userAgent, headers), headers, promise);
    }

    @Override
    public void getCacheStatus(String cacheKey, Promise promise) {
        promise.resolve(playbackCache.getCacheStatus(cacheKey));
    }

    @Override
    public void cancelPrefetch(String cacheKey, Promise promise) {
        if (cacheKey == null || cacheKey.isEmpty()) playbackCache.cancelAll();
        else playbackCache.cancel(cacheKey);
        promise.resolve(null);
    }

    @Override
    public void beginSwitch(int generation, Promise promise) {
        if (generation > latestSwitchGeneration) {
            latestSwitchGeneration = generation;
            player.setPlayWhenReady(false);
        }
        promise.resolve(null);
    }

    @Override
    public void playTrackNow(Collection<Track> tracks, long seekPositionMs, boolean autoPlay,
                             int generation, Promise promise) {
        if (generation > 0 && generation < latestSwitchGeneration) {
            promise.resolve(-1);
            return;
        }
        latestSwitchGeneration = Math.max(latestSwitchGeneration, generation);
        playbackCache.cancelExcept(tracks.iterator().next().cacheKey);

        List<MediaSource> trackList = new ArrayList<>(tracks.size());
        for (Track track : tracks) trackList.add(track.toMediaSource(context, this));
        Integer previousIndex = getCurrentTrackIndex();
        long previousPosition = player.getCurrentPosition();
        player.setPlayWhenReady(false);
        synchronized (queue) {
            queue.clear();
            queue.addAll(tracks);
        }
        lastKnownWindow = C.INDEX_UNSET;
        replacingQueue = true;
        try {
            player.setMediaSources(trackList, 0, Math.max(0L, seekPositionMs));
            player.prepare();
            prepared = true;
            notifyTrackTransition(previousIndex, previousPosition);
        } finally {
            replacingQueue = false;
        }
        player.setPlayWhenReady(autoPlay);
        promise.resolve(0);
    }

    @Override
    public void onMediaItemTransition(@Nullable MediaItem mediaItem, int reason) {
        if (!replacingQueue) super.onMediaItemTransition(mediaItem, reason);
    }

    public void isCached(String url, Promise promise) {
        promise.resolve(cache != null && url != null && !url.isEmpty()
                && cache.getCachedLength(url, 0, Long.MAX_VALUE) > 0);
    }`, 'public void removeCache(String cacheKey, Promise promise)'],
    [`        promise.resolve(cache != null && url != null && !url.isEmpty()
                && cache.getCachedLength(url, 0, Long.MAX_VALUE) > 0);`, `        if (playbackCache == null) promise.resolve(false);
        else playbackCache.isCachedAsync(url, promise);`],
    [`    public void clearCache(Promise promise) {
        if (cache != null) {
            for (String key: cache.getKeys()) {
                try {
                    cache.removeResource(key);
                } catch (Exception e) {
                    Log.e(Utils.LOG, e.getMessage());
                }
            }
        } else {
            Log.d(Utils.LOG, "Cache is not initialized.");
        }
        promise.resolve(null);
    }`, `    public void clearCache(Promise promise) {
        playbackCache.clear(promise);
    }`],
    ['        super.destroy();\n\n        if(cache != null) {',
      '        super.destroy();\n\n        if (playbackCache != null) playbackCache.shutdown();\n        if(cache != null) {'],
    [`    @Override
    public void getCacheStatus(String cacheKey, Promise promise) {
        promise.resolve(playbackCache.getCacheStatus(cacheKey));
    }`, `    @Override
    public void getCacheStatus(String cacheKey, Promise promise) {
        playbackCache.getCacheStatusAsync(cacheKey, promise);
    }

    @Override
    public void removeCache(String cacheKey, Promise promise) {
        playbackCache.remove(cacheKey, promise);
    }`],
  ]],
  ['service/player/ExoPlayback.java', [
    ['import java.util.List;\nimport java.util.Objects;', 'import java.util.List;\nimport java.util.Map;\nimport java.util.Objects;'],
    ['    public abstract void clearCache(Promise promise);', `    public abstract void clearCache(Promise promise);

    public abstract void prefetchToCache(String url, String cacheKey, long maxBytes, String userAgent,
                                         Map<String, String> headers, Promise promise);

    public abstract void getCacheStatus(String cacheKey, Promise promise);

    public abstract void cancelPrefetch(String cacheKey, Promise promise);

    public abstract void beginSwitch(int generation, Promise promise);

    public abstract void playTrackNow(Collection<Track> tracks, long seekPositionMs, boolean autoPlay,
                                      int generation, Promise promise);`, 'public abstract void removeCache(String cacheKey, Promise promise);'],
    ['            Integer prevIndex = lastKnownWindow == C.INDEX_UNSET ? null : lastKnownWindow;\n            Integer nextIndex = getCurrentTrackIndex();\n            Track next = nextIndex == null ? null : queue.get(nextIndex);\n\n            // Track changed',
      '            Integer prevIndex = lastKnownWindow == C.INDEX_UNSET ? null : lastKnownWindow;\n\n            // Track changed'],
    ['reason == Player.DISCONTINUITY_REASON_AUTO_TRANSITION && lastKnownWindow != C.INDEX_UNSET',
      'reason == Player.MEDIA_ITEM_TRANSITION_REASON_AUTO && lastKnownWindow != C.INDEX_UNSET'],
    [`            manager.onTrackUpdate(prevIndex, lastKnownPosition, nextIndex, next);
        }
        lastKnownWindow = player.getCurrentMediaItemIndex();
        lastKnownPosition = player.getCurrentPosition();
    }`, `            notifyTrackTransition(prevIndex, lastKnownPosition);
        } else {
            lastKnownPosition = player.getCurrentPosition();
        }
    }

    protected void notifyTrackTransition(Integer previousIndex, long previousPosition) {
        Integer nextIndex = getCurrentTrackIndex();
        Track next = nextIndex == null ? null : queue.get(nextIndex);
        lastKnownWindow = player.getCurrentMediaItemIndex();
        lastKnownPosition = player.getCurrentPosition();
        manager.onTrackUpdate(previousIndex, previousPosition, nextIndex, next);
    }`],
    ['        manager.onError(code, Objects.requireNonNull(error.getCause()).getMessage());',
      '        manager.onError(code, cause != null && cause.getMessage() != null ? cause.getMessage() : error.getMessage());'],
    [`    public abstract void getCacheStatus(String cacheKey, Promise promise);

    public abstract void cancelPrefetch(String cacheKey, Promise promise);`, `    public abstract void getCacheStatus(String cacheKey, Promise promise);

    public abstract void removeCache(String cacheKey, Promise promise);

    public abstract void cancelPrefetch(String cacheKey, Promise promise);`],
  ]],
  ['service/models/Track.java', [
    ['import androidx.media3.common.util.UnstableApi;\nimport androidx.media3.common.util.Util;\nimport androidx.media3.datasource.DataSource;',
      'import androidx.media3.common.util.UnstableApi;\nimport androidx.media3.datasource.DataSource;'],
    ['import androidx.media3.datasource.DefaultDataSource;\nimport androidx.media3.datasource.DefaultHttpDataSource;\nimport androidx.media3.datasource.RawResourceDataSource;',
      'import androidx.media3.datasource.DefaultDataSource;\nimport androidx.media3.datasource.RawResourceDataSource;'],
    ['import com.guichaguri.trackplayer.service.player.LocalPlayback;',
      'import com.guichaguri.trackplayer.service.player.LocalPlayback;\nimport com.guichaguri.trackplayer.service.player.PlaybackCache;'],
    ['    public String userAgent;\n', '    public String userAgent;\n    public final String cacheKey;\n    public final boolean cacheOnly;\n'],
    ['        userAgent = bundle.getString("userAgent");',
      '        userAgent = bundle.getString("userAgent");\n        cacheKey = bundle.getString("cacheKey");\n        cacheOnly = bundle.getBoolean("cacheOnly", false);'],
    [`        // Updates the user agent if not set
        if(userAgent == null || userAgent.isEmpty())
            userAgent = Util.getUserAgent(ctx, "react-native-track-player");

        DataSource.Factory ds;

        if(resourceId != 0) {`, `        DataSource.Factory ds;
        boolean hasCacheKey = cacheKey != null && !cacheKey.isEmpty();
        boolean useCacheOnly = cacheOnly && hasCacheKey;
        boolean remote = resourceId == 0 && !Utils.isLocal(uri);

        if (useCacheOnly) {
            if (type != TrackType.DEFAULT) {
                throw new IllegalArgumentException("Cache-only playback requires a progressive track");
            }
            ds = playback.enableCacheOnly();
        } else if(resourceId != 0) {`],
    [`            // Creates a default http source factory, enabling cross protocol redirects
            DefaultHttpDataSource.Factory factory = new DefaultHttpDataSource.Factory()
                    .setUserAgent(userAgent)
                    .setConnectTimeoutMs(DefaultHttpDataSource.DEFAULT_CONNECT_TIMEOUT_MILLIS)
                    .setReadTimeoutMs(DefaultHttpDataSource.DEFAULT_READ_TIMEOUT_MILLIS)
                    .setAllowCrossProtocolRedirects(true);

            if(headers != null) {
                factory.setDefaultRequestProperties(headers);
            }

            ds = playback.enableCaching(factory);`, `            userAgent = PlaybackCache.resolveUserAgent(ctx, userAgent, headers);
            ds = playback.enableCaching(PlaybackCache.createHttpDataSourceFactory(userAgent, headers));`],
    ['            default:\n                return new ProgressiveMediaSource.Factory', `            default:
                MediaItem.Builder itemBuilder = new MediaItem.Builder().setUri(uri);
                if (hasCacheKey && (remote || useCacheOnly)) itemBuilder.setCustomCacheKey(cacheKey);
                MediaItem mediaItem = itemBuilder.build();
                return new ProgressiveMediaSource.Factory`],
    ['                        .createMediaSource(MediaItem.fromUri(uri));\n        }',
      '                        .createMediaSource(mediaItem);\n        }'],
    ['.setConstantBitrateSeekingEnabled(true)', '.setConstantBitrateSeekingEnabled(true)\n                        .setMp3ExtractorFlags(androidx.media3.extractor.mp3.Mp3Extractor.FLAG_ENABLE_INDEX_SEEKING)'],
  ]],
  ['module/MusicModule.java', [
    ['import com.facebook.react.bridge.ReadableMap;',
      'import com.facebook.react.bridge.ReadableMap;\nimport com.facebook.react.bridge.ReadableMapKeySetIterator;\nimport com.facebook.react.bridge.ReadableType;'],
    ['    @ReactMethod\n    public void isCached(String url, final Promise callback) {', `    @ReactMethod
    public void beginSwitch(int generation, Promise promise) {
        waitForConnection(() -> binder.getPlayback().beginSwitch(generation, promise));
    }

    @ReactMethod
    public void playTrackNow(ReadableArray tracks, double seekSeconds, boolean autoPlay,
                             int generation, Promise promise) {
        final ArrayList bundleList = Arguments.toList(tracks);
        waitForConnection(() -> {
            try {
                List<Track> trackList = Track.createTracks(getReactApplicationContext(), bundleList, binder.getRatingType());
                if (trackList == null || trackList.isEmpty()) {
                    promise.reject("invalid_track_object", "At least one track is required");
                    return;
                }
                binder.getPlayback().playTrackNow(trackList, Utils.toMillis(seekSeconds), autoPlay, generation, promise);
            } catch (Exception ex) {
                promise.reject("play_track_failed", ex);
            }
        });
    }

    @ReactMethod
    public void prefetchToCache(String url, String cacheKey, double maxBytes, ReadableMap headers, Promise promise) {
        Map<String, String> requestHeaders = new HashMap<>();
        if (headers != null) {
            ReadableMapKeySetIterator keys = headers.keySetIterator();
            while (keys.hasNextKey()) {
                String key = keys.nextKey();
                if (headers.getType(key) == ReadableType.String) requestHeaders.put(key, headers.getString(key));
            }
        }
        waitForConnection(() -> binder.getPlayback().prefetchToCache(url, cacheKey, (long)maxBytes,
                null, requestHeaders, promise));
    }

    @ReactMethod
    public void getCacheStatus(String cacheKey, Promise promise) {
        waitForConnection(() -> binder.getPlayback().getCacheStatus(cacheKey, promise));
    }

    @ReactMethod
    public void cancelPrefetch(String cacheKey, Promise promise) {
        waitForConnection(() -> binder.getPlayback().cancelPrefetch(cacheKey, promise));
    }

    @ReactMethod
    public void isCached(String url, final Promise callback) {`, 'public void removeCache(String cacheKey, Promise promise)'],
    [`    @ReactMethod
    public void getCacheStatus(String cacheKey, Promise promise) {
        waitForConnection(() -> binder.getPlayback().getCacheStatus(cacheKey, promise));
    }

    @ReactMethod
    public void cancelPrefetch(String cacheKey, Promise promise) {`, `    @ReactMethod
    public void getCacheStatus(String cacheKey, Promise promise) {
        waitForConnection(() -> binder.getPlayback().getCacheStatus(cacheKey, promise));
    }

    @ReactMethod
    public void removeCache(String cacheKey, Promise promise) {
        waitForConnection(() -> binder.getPlayback().removeCache(cacheKey, promise));
    }

    @ReactMethod
    public void cancelPrefetch(String cacheKey, Promise promise) {`],
  ]],
]
function applyPatches(root, patches) {
  for (const [file, replacements] of patches) {
    const target = path.join(root, file)
    const original = fs.readFileSync(target, 'utf8')
    let source = original.replaceAll('\r\n', '\n')
    for (const [before, after, doneMarker] of replacements) {
      if (source.includes(after) || (doneMarker && source.includes(doneMarker))) continue
      const first = source.indexOf(before)
      if (first === -1 || source.indexOf(before, first + before.length) !== -1) {
        throw new Error(`Patch target changed: ${file} (${before.split('\n')[0].trim()})`)
      }
      source = source.replace(before, () => after)
    }
    if (source !== original) fs.writeFileSync(target, source)
  }
}

const playerExports = ['beginSwitch', 'playTrackNow', 'prefetchToCache', 'getCacheStatus', 'cancelPrefetch']
const playerLibPatches = [
  ['trackPlayer.js', [
    ['function isCached(url) {', `function beginSwitch(generation) {
    if (!isSetupedPlayer || !TrackPlayer.beginSwitch)
        return Promise.resolve();
    return TrackPlayer.beginSwitch(generation);
}
function playTrackNow(tracks, seekSeconds, autoPlay, generation) {
    if (!isSetupedPlayer || !TrackPlayer.playTrackNow)
        return Promise.resolve(-1);
    var items = (Array.isArray(tracks) ? tracks : [tracks]).map(function (track) {
        return Object.assign({}, track, {
            url: resolveImportedPath(track.url),
            artwork: resolveImportedPath(track.artwork)
        });
    });
    return TrackPlayer.playTrackNow(items, seekSeconds, autoPlay, generation);
}
function prefetchToCache(url, cacheKey, maxBytes, headers) {
    if (!isSetupedPlayer || !TrackPlayer.prefetchToCache)
        return Promise.resolve(false);
    return TrackPlayer.prefetchToCache(url, cacheKey, maxBytes === undefined ? 65536 : maxBytes, headers || {});
}
function getCacheStatus(cacheKey) {
    if (!isSetupedPlayer || !TrackPlayer.getCacheStatus)
        return Promise.resolve({ cachedBytes: 0, contentLength: -1, fullyCached: false, hasStart: false });
    return TrackPlayer.getCacheStatus(cacheKey);
}
function cancelPrefetch(cacheKey) {
    if (!isSetupedPlayer || !TrackPlayer.cancelPrefetch)
        return Promise.resolve();
    return TrackPlayer.cancelPrefetch(cacheKey || '');
}
function isCached(url) {`, 'function removeCache(cacheKey) {'],
    [`function getCacheStatus(cacheKey) {
    if (!isSetupedPlayer || !TrackPlayer.getCacheStatus)
        return Promise.resolve({ cachedBytes: 0, contentLength: -1, fullyCached: false, hasStart: false });
    return TrackPlayer.getCacheStatus(cacheKey);
}
function cancelPrefetch(cacheKey) {`, `function getCacheStatus(cacheKey) {
    if (!isSetupedPlayer || !TrackPlayer.getCacheStatus)
        return Promise.resolve({ cachedBytes: 0, contentLength: -1, fullyCached: false, hasStart: false });
    return TrackPlayer.getCacheStatus(cacheKey);
}
function removeCache(cacheKey) {
    if (!isSetupedPlayer || !TrackPlayer.removeCache)
        return Promise.resolve();
    return TrackPlayer.removeCache(cacheKey || '');
}
function cancelPrefetch(cacheKey) {`],
    ['    isCached: isCached,', playerExports.map(name => '    ' + name + ': ' + name + ',').join('\n') + '\n    isCached: isCached,', '    removeCache: removeCache,'],
    ['    getCacheStatus: getCacheStatus,\n    cancelPrefetch: cancelPrefetch,', '    getCacheStatus: getCacheStatus,\n    removeCache: removeCache,\n    cancelPrefetch: cancelPrefetch,'],
  ]],
  ['trackPlayer.d.ts', [
    ['declare function isCached(url: string): Promise<boolean>;', `export interface CacheStatus {
    cachedBytes: number;
    contentLength: number;
    fullyCached: boolean;
    hasStart: boolean;
}
type PlaybackTrack = Track & { cacheKey?: string; cacheOnly?: boolean };
declare function beginSwitch(generation: number): Promise<void>;
declare function playTrackNow(tracks: PlaybackTrack | PlaybackTrack[], seekSeconds: number, autoPlay: boolean, generation: number): Promise<number>;
declare function prefetchToCache(url: string, cacheKey: string, maxBytes?: number, headers?: Record<string, string>): Promise<boolean>;
declare function getCacheStatus(cacheKey: string): Promise<CacheStatus>;
declare function cancelPrefetch(cacheKey?: string): Promise<void>;
declare function isCached(url: string): Promise<boolean>;`, 'declare function removeCache(cacheKey: string): Promise<void>;'],
    ['declare function getCacheStatus(cacheKey: string): Promise<CacheStatus>;\ndeclare function cancelPrefetch(cacheKey?: string): Promise<void>;',
      'declare function getCacheStatus(cacheKey: string): Promise<CacheStatus>;\ndeclare function removeCache(cacheKey: string): Promise<void>;\ndeclare function cancelPrefetch(cacheKey?: string): Promise<void>;'],
    ['    isCached: typeof isCached;', playerExports.map(name => '    ' + name + ': typeof ' + name + ';').join('\n') + '\n    isCached: typeof isCached;', '    removeCache: typeof removeCache;'],
    ['    getCacheStatus: typeof getCacheStatus;\n    cancelPrefetch: typeof cancelPrefetch;', '    getCacheStatus: typeof getCacheStatus;\n    removeCache: typeof removeCache;\n    cancelPrefetch: typeof cancelPrefetch;'],
  ]],
]

applyPatches(playerRoot, playerPatches)
applyPatches(path.join(__dirname, 'node_modules/react-native-track-player/lib'), playerLibPatches)

for (const name of ['ReactiveAudio.java', 'AudioBands.java', 'PlaybackCache.java']) {
  const source = path.join(__dirname, 'android/player-patches', name)
  const target = path.join(playerRoot, 'service/player', name)
  if (!fs.existsSync(target) || !fs.readFileSync(target).equals(fs.readFileSync(source))) fs.copyFileSync(source, target)
}
console.log('Verified Android playback, cache and JS exports: react-native-track-player')
