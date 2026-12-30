package cn.toside.music.mobile.userApi;

import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.Message;
import android.util.Log;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.ReactApplicationContext;

import java.util.ArrayDeque;

public class JavaScriptThread extends HandlerThread {
  private final Object lock = new Object();
  private final ArrayDeque<String[]> queuedActions = new ArrayDeque<>();
  private volatile Handler handler;
  private QuickJS javaScriptExecutor;
  private final ReactApplicationContext reactContext;
  private final Bundle scriptInfo;
  private final JsHandler eventHandler;
  private final Runnable onStopped;
  private volatile boolean stopping;

  JavaScriptThread(ReactApplicationContext context, Bundle info, JsHandler eventHandler,
                   Runnable onStopped, String runtimeId) {
    super("QuickJS-" + runtimeId);
    this.reactContext = context;
    this.scriptInfo = info;
    this.eventHandler = eventHandler;
    this.onStopped = onStopped;
  }

  public void startRuntime() {
    start();
  }

  @Override
  protected void onLooperPrepared() {
    Looper looper = getLooper();
    if (looper == null) return;
    Handler created = new Handler(looper) {
      @Override
      public void handleMessage(@NonNull Message message) {
        switch (message.what) {
          case HandlerWhat.INIT:
            if (stopping) return;
            javaScriptExecutor = new QuickJS(reactContext, eventHandler);
            String result = javaScriptExecutor.loadScript(scriptInfo);
            if ("".equals(result)) {
              eventHandler.sendEmptyMessage(HandlerWhat.INIT_SUCCESS);
            } else {
              eventHandler.sendMessage(eventHandler.obtainMessage(HandlerWhat.INIT_FAILED, result));
            }
            break;
          case HandlerWhat.ACTION:
            if (!stopping && javaScriptExecutor != null) {
              String[] data = (String[]) message.obj;
              javaScriptExecutor.callJS(data[0], data[1]);
            }
            break;
          case HandlerWhat.DESTROY:
            destroyContext();
            break;
          default:
            Log.w("UserApi [handler]", "Unknown message what: " + message.what);
            break;
        }
      }
    };
    synchronized (lock) {
      this.handler = created;
      if (stopping) {
        queuedActions.clear();
        created.sendEmptyMessage(HandlerWhat.DESTROY);
        quitSafely();
        return;
      }
      created.sendEmptyMessage(HandlerWhat.INIT);
      while (!queuedActions.isEmpty()) {
        String[] action = queuedActions.poll();
        if (action != null) {
          created.sendMessage(created.obtainMessage(HandlerWhat.ACTION, action));
        }
      }
    }
  }

  @Override
  public void run() {
    try {
      super.run();
    } catch (RuntimeException | LinkageError ex) {
      Log.e("UserApi", "QuickJS thread failed", ex);
      eventHandler.sendMessage(eventHandler.obtainMessage(HandlerWhat.INIT_FAILED, ex.toString()));
    } finally {
      try {
        destroyContext();
      } finally {
        onStopped.run();
      }
    }
  }

  private void destroyContext() {
    QuickJS executor = javaScriptExecutor;
    javaScriptExecutor = null;
    if (executor != null) executor.destroy();
  }

  public boolean sendAction(String action, String info) {
    synchronized (lock) {
      if (stopping) return false;
      Handler current = this.handler;
      if (current == null) {
        queuedActions.add(new String[]{action, info});
        return true;
      }
      return current.sendMessage(current.obtainMessage(HandlerWhat.ACTION, new String[]{action, info}));
    }
  }

  public void stopThread() {
    synchronized (lock) {
      if (stopping) return;
      stopping = true;
      queuedActions.clear();
      eventHandler.close();
      Handler current = this.handler;
      if (current != null) {
        current.removeCallbacksAndMessages(null);
        current.sendEmptyMessage(HandlerWhat.DESTROY);
        quitSafely();
      }
    }
  }
}
