package cn.toside.music.mobile.crypto;

import android.util.Base64;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import java.security.Key;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.spec.InvalidKeySpecException;
import java.security.spec.KeySpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class CryptoModule extends ReactContextBaseJavaModule {
  private static final AtomicInteger THREAD_COUNTER = new AtomicInteger(1);
  // 有界后台加密线程池，避免异步 AES/RSA 阻塞 RN 单线程 mqt_native_modules（UIManager/Networking 共用）
  private static final ExecutorService CRYPTO_EXECUTOR = createCryptoExecutor();

  private static ExecutorService createCryptoExecutor() {
    ThreadPoolExecutor executor = new ThreadPoolExecutor(
      2,
      4,
      30L,
      TimeUnit.SECONDS,
      new LinkedBlockingQueue<>(256),
      runnable -> {
        Thread thread = new Thread(runnable, "musicplus-crypto-" + THREAD_COUNTER.getAndIncrement());
        thread.setDaemon(true);
        return thread;
      },
      new ThreadPoolExecutor.CallerRunsPolicy()
    );
    executor.allowCoreThreadTimeOut(true);
    return executor;
  }

  private final ReactApplicationContext reactContext;

  CryptoModule(ReactApplicationContext reactContext) {
    super(reactContext);
    this.reactContext = reactContext;
  }

  private boolean canDeliverPromise(Promise promise) {
    return promise != null && reactContext != null && reactContext.hasActiveReactInstance();
  }

  @Override
  public String getName() {
    return "CryptoModule";
  }

  @ReactMethod
  public void generateRsaKey(Promise promise) {
    CRYPTO_EXECUTOR.execute(() -> {
      if (!canDeliverPromise(promise)) return;
      WritableMap params;
      try {
        KeyPair kp = RSA.getKeyPair();
        if (kp == null) {
          promise.reject("-1", "KeyPair generation failed");
          return;
        }
        String publicKeyBytesBase64 = new String(Base64.encode(kp.getPublic().getEncoded(), Base64.DEFAULT));

        KeyFactory keyFac;
        try {
          keyFac = KeyFactory.getInstance("RSA");
        } catch (NoSuchAlgorithmException e) {
          promise.reject("-1", e.toString());
          return;
        }
        KeySpec keySpec = new PKCS8EncodedKeySpec(kp.getPrivate().getEncoded());
        Key key;
        try {
          key = keyFac.generatePrivate(keySpec);
        } catch (InvalidKeySpecException e) {
          promise.reject("-1", e.toString());
          return;
        }
        String privateKeyBytesBase64 = new String(Base64.encode(key.getEncoded(), Base64.DEFAULT));
        params = Arguments.createMap();
        params.putString("publicKey", publicKeyBytesBase64);
        params.putString("privateKey", privateKeyBytesBase64);
      } catch (Throwable err) {
        if (canDeliverPromise(promise)) promise.reject("-1", err.getMessage(), err);
        return;
      }
      if (canDeliverPromise(promise)) promise.resolve(params);
    });
  }

  @ReactMethod
  public void rsaEncrypt(String text, String key, String padding, Promise promise) {
    CRYPTO_EXECUTOR.execute(() -> {
      if (!canDeliverPromise(promise)) return;
      String result;
      try {
        result = RSA.encryptRSAToString(text, key, padding);
      } catch (Throwable err) {
        if (canDeliverPromise(promise)) promise.reject("CRYPTO_ERROR", err.getMessage(), err);
        return;
      }
      if (canDeliverPromise(promise)) promise.resolve(result);
    });
  }

  @ReactMethod
  public void rsaDecrypt(String text, String key, String padding, Promise promise) {
    CRYPTO_EXECUTOR.execute(() -> {
      if (!canDeliverPromise(promise)) return;
      String result;
      try {
        result = RSA.decryptRSAToString(text, key, padding);
      } catch (Throwable err) {
        if (canDeliverPromise(promise)) promise.reject("CRYPTO_ERROR", err.getMessage(), err);
        return;
      }
      if (canDeliverPromise(promise)) promise.resolve(result);
    });
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  public String rsaEncryptSync(String text, String key, String padding) {
    return RSA.encryptRSAToString(text, key, padding);
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  public String rsaDecryptSync(String text, String key, String padding) {
    return RSA.decryptRSAToString(text, key, padding);
  }

  @ReactMethod
  public void aesEncrypt(String text, String key, String iv, String mode, Promise promise) {
    CRYPTO_EXECUTOR.execute(() -> {
      if (!canDeliverPromise(promise)) return;
      String result;
      try {
        result = AES.encrypt(text, key, iv, mode);
      } catch (Throwable err) {
        if (canDeliverPromise(promise)) promise.reject("CRYPTO_ERROR", err.getMessage(), err);
        return;
      }
      if (canDeliverPromise(promise)) promise.resolve(result);
    });
  }

  @ReactMethod
  public void aesDecrypt(String text, String key, String iv, String mode, Promise promise) {
    CRYPTO_EXECUTOR.execute(() -> {
      if (!canDeliverPromise(promise)) return;
      String result;
      try {
        result = AES.decrypt(text, key, iv, mode);
      } catch (Throwable err) {
        if (canDeliverPromise(promise)) promise.reject("CRYPTO_ERROR", err.getMessage(), err);
        return;
      }
      if (canDeliverPromise(promise)) promise.resolve(result);
    });
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  public String aesEncryptSync(String text, String key, String iv, String mode) {
    return AES.encrypt(text, key, iv, mode);
  }

  @ReactMethod(isBlockingSynchronousMethod = true)
  public String aesDecryptSync(String text, String key, String iv, String mode) {
    return AES.decrypt(text, key, iv, mode);
  }

  @ReactMethod
  public void sha1(String input, Promise promise) {
    CRYPTO_EXECUTOR.execute(() -> {
      if (canDeliverPromise(promise)) digest(input, "SHA-1", promise);
    });
  }

  @ReactMethod
  public void sha256(String input, Promise promise) {
    CRYPTO_EXECUTOR.execute(() -> {
      if (canDeliverPromise(promise)) digest(input, "SHA-256", promise);
    });
  }

  private void digest(String input, String algorithm, Promise promise) {
    try {
      MessageDigest md = MessageDigest.getInstance(algorithm);
      byte[] messageDigest = md.digest(input.getBytes("UTF-8"));

      StringBuilder hexString = new StringBuilder();
      for (byte b : messageDigest) {
        String hex = Integer.toHexString(0xFF & b);
        if (hex.length() == 1) {
          hexString.append('0');
        }
        hexString.append(hex);
      }

      promise.resolve(hexString.toString());
    } catch (Exception e) {
      promise.reject("HASH_ERROR", "哈希计算失败", e);
    }
  }

}

