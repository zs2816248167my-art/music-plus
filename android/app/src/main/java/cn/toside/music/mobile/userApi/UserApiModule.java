package cn.toside.music.mobile.userApi;

import android.os.Bundle;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class UserApiModule extends ReactContextBaseJavaModule {
  private static final String DEFAULT_RUNTIME = "default";
  private static final int MAX_RUNTIMES = 3;

  private final ConcurrentHashMap<String, JavaScriptThread> runtimeThreads = new ConcurrentHashMap<>();
  private final Map<String, PendingScript> pendingScripts = new HashMap<>();
  private final ReactApplicationContext reactContext;
  private final UtilsEvent utilsEvent;
  private boolean invalidated;

  private int listenerCount = 0;

  UserApiModule(ReactApplicationContext reactContext) {
    super(reactContext);
    this.reactContext = reactContext;
    this.utilsEvent = new UtilsEvent(reactContext);
  }

  @Override
  public String getName() {
    return "UserApiModule";
  }

  @ReactMethod
  public void addListener(String eventName) {
    if (listenerCount == 0) {
      // Set up any upstream listeners or background tasks as necessary
    }

    listenerCount += 1;
  }

  @ReactMethod
  public void removeListeners(Integer count) {
    listenerCount -= count;
    if (listenerCount == 0) {
      // Remove upstream listeners, stop unnecessary background tasks
    }
  }

  @ReactMethod
  public void loadScript(ReadableMap data) {
    loadScriptForRuntime(DEFAULT_RUNTIME, data);
  }

  @ReactMethod
  public void sendAction(String action, String info) {
    sendActionForRuntime(DEFAULT_RUNTIME, action, info);
  }

  @ReactMethod
  public void destroy() {
    destroyRuntime(DEFAULT_RUNTIME);
  }

  @ReactMethod
  public void loadScriptForRuntime(String runtimeId, ReadableMap data) {
    if (runtimeId == null || runtimeId.isEmpty() || data == null) return;
    JavaScriptThread threadToStart = null;
    JavaScriptThread threadToStop = null;
    Bundle bundle = Arguments.toBundle(data);
    synchronized (this) {
      if (invalidated) return;
      JavaScriptThread thread = runtimeThreads.get(runtimeId);
      if (thread == null && runtimeThreads.size() >= MAX_RUNTIMES) {
        JsHandler handler = new JsHandler(reactContext.getMainLooper(), utilsEvent, runtimeId);
        handler.sendMessage(handler.obtainMessage(HandlerWhat.INIT_FAILED, "QuickJS runtime limit reached"));
        return;
      }

      PendingScript script = new PendingScript(bundle);
      if (thread == null) {
        threadToStart = createRuntimeLocked(runtimeId, script);
      } else {
        pendingScripts.put(runtimeId, script);
        threadToStop = thread;
      }
    }
    if (threadToStop != null) threadToStop.stopThread();
    if (threadToStart != null) threadToStart.startRuntime();
  }

  @ReactMethod
  public void sendActionForRuntime(String runtimeId, String action, String info) {
    if (runtimeId == null) return;
    JavaScriptThread thread;
    synchronized (this) {
      if (invalidated) return;
      PendingScript pending = pendingScripts.get(runtimeId);
      if (pending != null) {
        pending.actions.add(new String[]{action, info});
        return;
      }
      thread = runtimeThreads.get(runtimeId);
    }
    if (thread != null) thread.sendAction(action, info);
  }

  @ReactMethod
  public void destroyRuntime(String runtimeId) {
    if (runtimeId == null) return;
    JavaScriptThread thread;
    synchronized (this) {
      pendingScripts.remove(runtimeId);
      thread = runtimeThreads.get(runtimeId);
    }
    if (thread != null) thread.stopThread();
  }

  private JavaScriptThread createRuntimeLocked(String runtimeId, PendingScript script) {
    JsHandler handler = new JsHandler(reactContext.getMainLooper(), utilsEvent, runtimeId);
    final JavaScriptThread[] holder = new JavaScriptThread[1];
    JavaScriptThread thread = new JavaScriptThread(reactContext, script.info, handler,
        () -> onRuntimeStopped(runtimeId, holder[0]), runtimeId);
    holder[0] = thread;
    runtimeThreads.put(runtimeId, thread);
    for (String[] action : script.actions) thread.sendAction(action[0], action[1]);
    return thread;
  }

  private void onRuntimeStopped(String runtimeId, JavaScriptThread stoppedThread) {
    JavaScriptThread nextThread = null;
    synchronized (this) {
      if (stoppedThread != null) {
        runtimeThreads.remove(runtimeId, stoppedThread);
      } else {
        runtimeThreads.remove(runtimeId);
      }
      PendingScript pending = pendingScripts.remove(runtimeId);
      if (!invalidated && pending != null && !runtimeThreads.containsKey(runtimeId)) {
        nextThread = createRuntimeLocked(runtimeId, pending);
      }
    }
    if (nextThread != null) nextThread.startRuntime();
  }

  @Override
  public void invalidate() {
    JavaScriptThread[] threadsToStop;
    synchronized (this) {
      invalidated = true;
      pendingScripts.clear();
      threadsToStop = runtimeThreads.values().toArray(new JavaScriptThread[0]);
      runtimeThreads.clear();
    }
    for (JavaScriptThread thread : threadsToStop) thread.stopThread();
    super.invalidate();
  }

  private static final class PendingScript {
    final Bundle info;
    final ArrayDeque<String[]> actions = new ArrayDeque<>();

    PendingScript(Bundle info) {
      this.info = info;
    }
  }
}
