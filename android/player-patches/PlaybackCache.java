package com.guichaguri.trackplayer.service.player;

import android.content.Context;
import android.net.Uri;
import android.util.Log;

import androidx.media3.common.C;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.common.util.Util;
import androidx.media3.datasource.DataSource;
import androidx.media3.datasource.DataSpec;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.datasource.HttpUtil;
import androidx.media3.datasource.TransferListener;
import androidx.media3.datasource.cache.CacheDataSource;
import androidx.media3.datasource.cache.CacheWriter;
import androidx.media3.datasource.cache.ContentMetadata;
import androidx.media3.datasource.cache.ContentMetadataMutations;
import androidx.media3.datasource.cache.SimpleCache;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.WritableMap;
import com.guichaguri.trackplayer.service.Utils;

import java.io.IOException;
import java.io.InterruptedIOException;
import java.net.HttpURLConnection;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

@UnstableApi
public final class PlaybackCache {
    private static final long MIN_FULL_AUDIO_BYTES = 40960L;
    private static final long MAX_PREFETCH_BYTES = 2 * 1024 * 1024L;

    private final SimpleCache cache;
    private final ThreadPoolExecutor executor = singleWorker("TrackPlayer-prefetch");
    private final ThreadPoolExecutor queryExecutor = singleWorker("TrackPlayer-cache-query");
    private PrefetchJob latestJob;
    private int pendingClears;

    public PlaybackCache(SimpleCache cache) {
        this.cache = cache;
    }

    private static ThreadPoolExecutor singleWorker(String name) {
        return new ThreadPoolExecutor(1, 1, 0, TimeUnit.MILLISECONDS, new LinkedBlockingQueue<>(), runnable -> {
            Thread thread = new Thread(runnable, name);
            thread.setDaemon(true);
            return thread;
        });
    }

    public static DefaultHttpDataSource.Factory createHttpDataSourceFactory(
            String userAgent, Map<String, String> headers) {
        DefaultHttpDataSource.Factory factory = new DefaultHttpDataSource.Factory()
                .setUserAgent(userAgent)
                .setConnectTimeoutMs(5000)
                .setReadTimeoutMs(6000)
                .setAllowCrossProtocolRedirects(true);
        if (headers != null) factory.setDefaultRequestProperties(headers);
        return factory;
    }

    public static String resolveUserAgent(Context context, String userAgent, Map<String, String> headers) {
        if (!isEmpty(userAgent)) return userAgent;
        if (headers != null) {
            for (Map.Entry<String, String> header : headers.entrySet()) {
                if ("User-Agent".equalsIgnoreCase(header.getKey()) && !isEmpty(header.getValue())) {
                    return header.getValue();
                }
            }
        }
        return Util.getUserAgent(context, "react-native-track-player");
    }

    public synchronized void prefetch(String url, String cacheKey, long maxBytes, String userAgent,
                                      Map<String, String> headers, Promise promise) {
        if (cache == null || isEmpty(url) || isEmpty(cacheKey) || maxBytes < 0
                || executor.isShutdown() || pendingClears > 0) {
            promise.resolve(false);
            return;
        }
        long limit = Math.min(maxBytes, MAX_PREFETCH_BYTES);
        if (limit == 0) {
            promise.resolve(true);
            return;
        }
        if (latestJob != null && latestJob.cacheKey.equals(cacheKey) && latestJob.limit >= limit) {
            latestJob.promises.add(promise);
            return;
        }
        cancelAll();
        latestJob = new PrefetchJob(url, cacheKey, limit, userAgent, headers, promise);
        executor.execute(latestJob);
    }

    private boolean hasEnoughCached(String key, long wantedBytes) {
        long prefix = getCachedPrefixBytes(cache, key);
        long length = ContentMetadata.getContentLength(cache.getContentMetadata(key));
        return prefix >= wantedBytes || (length >= MIN_FULL_AUDIO_BYTES && prefix >= length);
    }

    private static boolean isEmpty(String value) {
        return value == null || value.isEmpty();
    }

    private static long getCachedPrefixBytes(SimpleCache cache, String key) {
        return cache == null || isEmpty(key) ? 0 : Math.max(0, cache.getCachedLength(key, 0, Long.MAX_VALUE));
    }

    public WritableMap getCacheStatus(String cacheKey) {
        long cachedBytes = getCachedPrefixBytes(cache, cacheKey);
        long contentLength = cache == null || isEmpty(cacheKey) ? C.LENGTH_UNSET
                : ContentMetadata.getContentLength(cache.getContentMetadata(cacheKey));
        boolean fullyCached = contentLength >= MIN_FULL_AUDIO_BYTES && cachedBytes >= contentLength;
        WritableMap status = Arguments.createMap();
        status.putDouble("cachedBytes", cachedBytes);
        status.putDouble("contentLength", contentLength);
        status.putBoolean("fullyCached", fullyCached);
        status.putBoolean("hasStart", cachedBytes >= 32 * 1024 || fullyCached);
        return status;
    }

    private interface CacheQuery {
        Object read(String key);
    }

    public void getCacheStatusAsync(String cacheKey, Promise promise) {
        queryCache(cacheKey, promise, this::getCacheStatus);
    }

    public void isCachedAsync(String cacheKey, Promise promise) {
        queryCache(cacheKey, promise, key -> getCachedPrefixBytes(cache, key) > 0);
    }

    private void queryCache(String cacheKey, Promise promise, CacheQuery query) {
        if (cache == null || isEmpty(cacheKey) || queryExecutor.isShutdown()) {
            promise.resolve(query.read(null));
            return;
        }
        try {
            queryExecutor.execute(() -> {
                Object result;
                try {
                    result = query.read(queryExecutor.isShutdown() ? null : cacheKey);
                } catch (Exception ex) {
                    result = query.read(null);
                }
                promise.resolve(result);
            });
        } catch (RejectedExecutionException ex) {
            promise.resolve(query.read(null));
        }
    }

    public synchronized void remove(String cacheKey, Promise promise) {
        cancel(cacheKey);
        if (cache == null || isEmpty(cacheKey) || executor.isShutdown()) {
            promise.resolve(null);
            return;
        }
        executor.execute(new CacheMutation(cacheKey, promise));
    }

    public synchronized void cancel(String cacheKey) {
        if (latestJob != null && latestJob.cacheKey.equals(cacheKey)) cancelAll();
    }

    public synchronized void cancelExcept(String cacheKey) {
        if (latestJob != null && !latestJob.cacheKey.equals(cacheKey)) cancelAll();
    }

    public synchronized void cancelAll() {
        if (latestJob == null) return;
        PrefetchJob job = latestJob;
        latestJob = null;
        job.canceled.set(true);
        CacheWriter writer = job.writer;
        if (writer != null) writer.cancel();
        executor.remove(job);
        job.resolve(false);
    }

    public synchronized void clear(Promise promise) {
        cancelAll();
        if (cache == null || executor.isShutdown()) {
            promise.resolve(null);
            return;
        }
        pendingClears++;
        executor.execute(new CacheMutation(null, promise));
    }

    private final class CacheMutation implements Runnable {
        private final String cacheKey;
        private final Promise promise;

        CacheMutation(String cacheKey, Promise promise) {
            this.cacheKey = cacheKey;
            this.promise = promise;
        }

        void cancel() {
            if (cacheKey == null) {
                synchronized (PlaybackCache.this) {
                    pendingClears--;
                }
                promise.reject("cache_clear_failed", "Playback cache closed");
            } else {
                promise.resolve(null);
            }
        }

        @Override
        public void run() {
            if (cacheKey != null) {
                try {
                    cache.removeResource(cacheKey);
                } catch (Exception ex) {
                    Log.d(Utils.LOG, "Playback cache remove failed: " + ex.getClass().getSimpleName());
                } finally {
                    promise.resolve(null);
                }
                return;
            }
            try {
                for (String key : new ArrayList<>(cache.getKeys())) {
                    if (executor.isShutdown()) throw new InterruptedIOException("Playback cache closed");
                    try {
                        cache.removeResource(key);
                    } catch (Exception singleEx) {
                        Log.d(Utils.LOG, "Playback cache clear single key failed: " + singleEx.getClass().getSimpleName());
                    }
                }
                promise.resolve(null);
            } catch (Exception ex) {
                promise.reject("cache_clear_failed", ex);
            } finally {
                synchronized (PlaybackCache.this) {
                    pendingClears--;
                }
            }
        }
    }

    public void shutdown() {
        List<Runnable> pending;
        synchronized (this) {
            cancelAll();
            pending = executor.shutdownNow();
            queryExecutor.shutdown();
        }
        long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(400);
        for (Runnable task : pending) {
            if (task instanceof CacheMutation) ((CacheMutation) task).cancel();
        }
        try {
            executor.awaitTermination(deadline - System.nanoTime(), TimeUnit.NANOSECONDS);
            queryExecutor.awaitTermination(deadline - System.nanoTime(), TimeUnit.NANOSECONDS);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

    private static final class PrefetchState {
        final AtomicLong totalBytesRead = new AtomicLong(0L);
        volatile long contentLength = C.LENGTH_UNSET;
        volatile boolean reachedEnd;
    }

    private final class PrefetchJob implements Runnable {
        private final String url;
        private final String cacheKey;
        private final long limit;
        private final String userAgent;
        private final Map<String, String> headers;
        private final List<Promise> promises = new ArrayList<>();
        private final AtomicBoolean canceled = new AtomicBoolean();
        private volatile CacheWriter writer;

        PrefetchJob(String url, String cacheKey, long limit, String userAgent,
                    Map<String, String> headers, Promise promise) {
            this.url = url;
            this.cacheKey = cacheKey;
            this.limit = limit;
            this.userAgent = userAgent;
            this.headers = headers;
            promises.add(promise);
        }

        @Override
        public void run() {
            boolean success = false;
            try {
                if (!canceled.get()) success = download();
            } catch (Exception ex) {
                if (!canceled.get()) Log.d(Utils.LOG, "Playback prefetch failed: " + ex.getClass().getSimpleName());
            } finally {
                synchronized (PlaybackCache.this) {
                    if (latestJob == this) latestJob = null;
                    resolve(success && !canceled.get());
                }
            }
        }

        private boolean download() throws IOException {
            if (hasEnoughCached(cacheKey, limit)) return true;
            PrefetchState state = new PrefetchState();
            DefaultHttpDataSource.Factory httpFactory = createHttpDataSourceFactory(userAgent, headers);
            CacheDataSource source = new CacheDataSource.Factory().setCache(cache)
                    .setUpstreamDataSourceFactory(() -> new BoundedDataSource(
                            httpFactory.createDataSource(), limit, canceled, state))
                    .createDataSource();
            DataSpec spec = new DataSpec.Builder().setUri(Uri.parse(url)).setKey(cacheKey)
                    .setPosition(0).setLength(limit).build();
            writer = new CacheWriter(source, spec, new byte[32 * 1024], null);
            if (canceled.get()) writer.cancel();
            try {
                writer.cache();
            } catch (PrefetchLimitReached ex) {
                // An unbounded fallback reached the byte cap. CacheWriter has closed the sink.
            } finally {
                source.close();
            }
            if (canceled.get()) return false;
            if (state.contentLength >= MIN_FULL_AUDIO_BYTES) {
                ContentMetadataMutations metadata = new ContentMetadataMutations();
                ContentMetadataMutations.setContentLength(metadata, state.contentLength);
                cache.applyContentMetadataMutations(cacheKey, metadata);
            }
            long prefix = getCachedPrefixBytes(cache, cacheKey);
            return prefix >= limit || (prefix > 0 && (state.reachedEnd || hasEnoughCached(cacheKey, limit)));
        }

        private void resolve(boolean success) {
            for (Promise promise : promises) promise.resolve(success);
            promises.clear();
        }
    }

    private static final class PrefetchLimitReached extends IOException {}

    private static final class BoundedDataSource implements DataSource {
        private final DefaultHttpDataSource upstream;
        private final long limit;
        private final AtomicBoolean canceled;
        private final PrefetchState state;
        private long position;
        private long requestBytesRemaining;
        private long contentLength = C.LENGTH_UNSET;

        BoundedDataSource(DefaultHttpDataSource upstream, long limit, AtomicBoolean canceled, PrefetchState state) {
            this.upstream = upstream;
            this.limit = limit;
            this.canceled = canceled;
            this.state = state;
        }

        @Override
        public long open(DataSpec spec) throws IOException {
            checkCanceled();
            position = spec.position;
            requestBytesRemaining = spec.length;
            long available = remaining();
            if (available <= 0) throw new PrefetchLimitReached();

            // Supply Range ourselves so an HTTP 200 response cannot make Media3 read and
            // discard spec.position bytes during open(), outside the prefetch budget.
            long requestedLength = spec.length == C.LENGTH_UNSET ? C.LENGTH_UNSET
                    : Math.min(spec.length, available);
            String range = HttpUtil.buildRangeRequestHeader(position, requestedLength);
            Map<String, String> requestHeaders = new HashMap<>(spec.httpRequestHeaders);
            if (range != null) requestHeaders.put("Range", range);
            long responseLength = upstream.open(spec.buildUpon().setPosition(0)
                    .setLength(C.LENGTH_UNSET).setHttpRequestHeaders(requestHeaders).build());
            try {
                checkCanceled();
                int status = upstream.getResponseCode();
                if (status == HttpURLConnection.HTTP_PARTIAL) {
                    String contentRange = null;
                    for (Map.Entry<String, List<String>> header : upstream.getResponseHeaders().entrySet()) {
                        if ("Content-Range".equalsIgnoreCase(header.getKey()) && !header.getValue().isEmpty()) {
                            contentRange = header.getValue().get(0);
                            break;
                        }
                    }
                    if (contentRange == null || !contentRange.startsWith("bytes " + position + "-")) {
                        throw new IOException("Invalid Content-Range for prefetch");
                    }
                    contentLength = HttpUtil.getDocumentSize(contentRange);
                } else if (position != 0) {
                    throw new IOException("Server ignored the prefetch range");
                } else {
                    contentLength = responseLength;
                }
                if (contentLength > 0) state.contentLength = contentLength;
            } catch (IOException ex) {
                try {
                    upstream.close();
                } catch (IOException ignored) {}
                throw ex;
            }

            // On the unbounded retry CacheDataSource may persist this value as the
            // whole resource length. Report only the actual remaining document size.
            if (spec.length == C.LENGTH_UNSET) {
                return contentLength == C.LENGTH_UNSET ? C.LENGTH_UNSET : contentLength - position;
            }
            return responseLength;
        }

        @Override
        public int read(byte[] buffer, int offset, int length) throws IOException {
            checkCanceled();
            if (length == 0) return 0;
            if (requestBytesRemaining == 0) return C.RESULT_END_OF_INPUT;
            if (contentLength != C.LENGTH_UNSET && position >= contentLength) {
                state.reachedEnd = true;
                return C.RESULT_END_OF_INPUT;
            }
            long available = remaining();
            if (requestBytesRemaining != C.LENGTH_UNSET) available = Math.min(available, requestBytesRemaining);
            // Returning EOF here would let CacheDataSource record a false content length.
            if (available <= 0) throw new PrefetchLimitReached();
            int read = upstream.read(buffer, offset, (int) Math.min(length, available));
            checkCanceled();
            if (read == C.RESULT_END_OF_INPUT) {
                if (upstream.getResponseCode() == HttpURLConnection.HTTP_PARTIAL
                        && ((contentLength != C.LENGTH_UNSET && position < contentLength)
                        || (requestBytesRemaining != C.LENGTH_UNSET && requestBytesRemaining > 0))) {
                    throw new IOException("Partial response ended before the requested range");
                }
                state.reachedEnd = true;
            } else {
                position += read;
                state.totalBytesRead.addAndGet(read);
                if (requestBytesRemaining != C.LENGTH_UNSET) requestBytesRemaining -= read;
            }
            return read;
        }

        private long remaining() {
            return Math.min(limit - position, limit - state.totalBytesRead.get());
        }

        private void checkCanceled() throws InterruptedIOException {
            if (canceled.get()) throw new InterruptedIOException("Playback prefetch canceled");
        }

        @Override public void addTransferListener(TransferListener listener) { upstream.addTransferListener(listener); }
        @Override public Uri getUri() { return upstream.getUri(); }
        @Override public Map<String, List<String>> getResponseHeaders() { return upstream.getResponseHeaders(); }
        @Override public void close() throws IOException { upstream.close(); }
    }
}
