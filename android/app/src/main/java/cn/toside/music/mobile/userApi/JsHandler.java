package cn.toside.music.mobile.userApi;

import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.util.Log;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.WritableMap;

public class JsHandler extends Handler {
  private final UtilsEvent utilsEvent;
  private final String runtimeId;
  private volatile boolean closed;

  JsHandler(Looper looper, UtilsEvent utilsEvent, String runtimeId) {
    super(looper);
    this.utilsEvent = utilsEvent;
    this.runtimeId = runtimeId;
  }

  void close() {
    closed = true;
    removeCallbacksAndMessages(null);
  }

  private void sendEvent(WritableMap params) {
    if (closed) return;
    params.putString("runtimeId", this.runtimeId);
    try {
      this.utilsEvent.sendEvent(utilsEvent.API_ACTION, params);
    } catch (RuntimeException ignored) {
      // CatalystInstance 销毁瞬间忽略迟到事件，防止原生崩溃
    }
  }

  private void sendInitFailedEvent(String errorMessage) {
    WritableMap params = Arguments.createMap();
    params.putString("action", "init");
    params.putString("errorMessage", errorMessage);
    params.putString("data", "{ \"info\": null, \"status\": false, \"errorMessage\": \"Create JavaScript Env Failed\" }");
    sendEvent(params);
    sendLogEvent(new Object[]{"error", errorMessage});
  }

  private void sendLogEvent(Object[] data) {
    WritableMap params = Arguments.createMap();
    params.putString("action", "log");
    params.putString("type", (String) data[0]);
    params.putString("log", (String) data[1]);
    sendEvent(params);
  }

  private void sendActionEvent(String action, String data) {
    WritableMap params = Arguments.createMap();
    params.putString("action", action);
    params.putString("data", data);
    sendEvent(params);
  }

  @Override
  public void handleMessage(Message msg) {
    if (closed) return;
    switch (msg.what) {
      case HandlerWhat.INIT_SUCCESS: break;
      case HandlerWhat.INIT_FAILED:
        sendInitFailedEvent((String) msg.obj);
        break;
      case HandlerWhat.ACTION:
        Object[] action = (Object[]) msg.obj;
        sendActionEvent((String) action[0], (String) action[1]);
        // Log.d("UserApi [api call]", "action: " + action[0]);
        break;
      case HandlerWhat.LOG:
        sendLogEvent((Object[]) msg.obj);
        break;
      default:
        Log.w("UserApi [api call]", "Unknown message what: " + msg.what);
        break;
    }
  }
}
