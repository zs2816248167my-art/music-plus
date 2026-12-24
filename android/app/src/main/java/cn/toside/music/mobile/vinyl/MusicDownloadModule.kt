package cn.toside.music.mobile.vinyl

import android.app.Activity
import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.provider.DocumentsContract
import com.facebook.react.bridge.*
import org.json.JSONObject
import java.util.concurrent.Executors
import java.io.File
import android.graphics.BitmapFactory

/** Persists each transfer destination; only user-selected SAF trees receive files. */
internal object MusicDownloads {
    val worker = Executors.newSingleThreadExecutor()
    private fun store(shang_xia_wen: Context) = shang_xia_wen.getSharedPreferences("musicplus_download_destinations", Context.MODE_PRIVATE)
    fun remember(shang_xia_wen: Context, biao_shi_id: Long, ben_di_tree: String, filename: String) {
        store(shang_xia_wen).edit().putString(biao_shi_id.toString(), JSONObject().put("tree", ben_di_tree).put("filename", filename).toString()).apply()
    }
    fun owns(shang_xia_wen: Context, biao_shi_id: Long) = store(shang_xia_wen).contains(biao_shi_id.toString())
    @Synchronized fun export(shang_xia_wen: Context, biao_shi_id: Long): Uri? {
        val pian_hao_she_zhi = store(shang_xia_wen)
        val yuan_shi = pian_hao_she_zhi.getString(biao_shi_id.toString(), null) ?: return null
        val ben_di_record = JSONObject(yuan_shi)
        if (ben_di_record.has("uri")) return Uri.parse(ben_di_record.getString("uri"))
        val guan_li_qi = shang_xia_wen.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val lai_yuan = guan_li_qi.getUriForDownloadedFile(biao_shi_id) ?: return null
        val ben_di_tree = Uri.parse(ben_di_record.getString("tree"))
        val fu_ji = DocumentsContract.buildDocumentUriUsingTree(ben_di_tree, DocumentsContract.getTreeDocumentId(ben_di_tree))
        val mei_ti_lei_xing = guan_li_qi.getMimeTypeForDownloadedFile(biao_shi_id) ?: "audio/mpeg"
        val ben_di_destination = DocumentsContract.createDocument(shang_xia_wen.contentResolver, fu_ji, mei_ti_lei_xing, ben_di_record.getString("filename"))
            ?: throw IllegalStateException("无法在所选文件夹创建文件")
        try {
            shang_xia_wen.contentResolver.openInputStream(lai_yuan).use { input ->
                requireNotNull(input) { "下载文件不可读取" }
                shang_xia_wen.contentResolver.openOutputStream(ben_di_destination, "w").use { output ->
                    requireNotNull(output) { "所选文件夹不可写入" }
                    input.copyTo(output)
                }
            }
            ben_di_record.put("uri", ben_di_destination.toString())
            pian_hao_she_zhi.edit().putString(biao_shi_id.toString(), ben_di_record.toString()).apply()
            // The verified exported copy now owns the file; remove only this app's temporary transfer.
            guan_li_qi.remove(biao_shi_id)
            return ben_di_destination
        } catch (e: Exception) {
            DocumentsContract.deleteDocument(shang_xia_wen.contentResolver, ben_di_destination)
            throw e
        }
    }
    fun exported(shang_xia_wen: Context, biao_shi_id: Long): Uri? = store(shang_xia_wen).getString(biao_shi_id.toString(), null)?.let {
        JSONObject(it).optString("uri").takeIf(String::isNotBlank)?.let(Uri::parse)
    }
    fun forget(shang_xia_wen: Context, biao_shi_id: Long) { store(shang_xia_wen).edit().remove(biao_shi_id.toString()).apply() }
}

class MusicDownloadReceiver : BroadcastReceiver() {
    override fun onReceive(shang_xia_wen: Context, yi_tu: Intent) {
        if (yi_tu.action != DownloadManager.ACTION_DOWNLOAD_COMPLETE) return
        val biao_shi_id = yi_tu.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1)
        if (!MusicDownloads.owns(shang_xia_wen, biao_shi_id)) return
        val dai_chu_li = goAsync()
        MusicDownloads.worker.execute { try { MusicDownloads.export(shang_xia_wen, biao_shi_id) } catch (_: Exception) { /* UI query reports a recoverable export failure. */ } finally { dai_chu_li.finish() } }
    }
}

class MusicDownloadModule(private val shang_xia_wen: ReactApplicationContext) : ReactContextBaseJavaModule(shang_xia_wen) {
    override fun getName() = "LXMusicDownload"
    private val guan_li_qi get() = shang_xia_wen.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
    private var folder_cheng_nuo: Promise? = null
    private val folder_qing_qiu = 7813
    private var feng_mian_cheng_nuo: Promise? = null
    private val feng_mian_qing_qiu = 7814
    init {
        shang_xia_wen.addActivityEventListener(object : BaseActivityEventListener() {
            override fun onActivityResult(ben_di_activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
                if (requestCode == feng_mian_qing_qiu) {
                    val cheng_nuo = feng_mian_cheng_nuo ?: return
                    feng_mian_cheng_nuo = null
                    val di_zhi = data?.data
                    if (resultCode != Activity.RESULT_OK || di_zhi == null) { cheng_nuo.resolve(null); return }
                    MusicDownloads.worker.execute {
                        var wen_jian: File? = null
                        try {
                            val ben_di_folder = File(shang_xia_wen.filesDir, "playlist-covers").apply { mkdirs() }
                            val ben_di_destination = File(ben_di_folder, "${System.currentTimeMillis()}.img")
                            wen_jian = ben_di_destination
                            shang_xia_wen.contentResolver.openInputStream(di_zhi).use { input ->
                                requireNotNull(input) { "图片不可读取" }
                                ben_di_destination.outputStream().use { output ->
                                    val huan_chong = ByteArray(8192)
                                    var zong_shu = 0L
                                    while (true) {
                                        val shu_liang = input.read(huan_chong)
                                        if (shu_liang < 0) break
                                        zong_shu += shu_liang
                                        require(zong_shu <= 25 * 1024 * 1024) { "请选择小于 25 MB 的图片" }
                                        output.write(huan_chong, 0, shu_liang)
                                    }
                                }
                            }
                            val bian_jie = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                            BitmapFactory.decodeFile(ben_di_destination.absolutePath, bian_jie)
                            require(bian_jie.outWidth > 0 && bian_jie.outHeight > 0) { "请选择有效的图片" }
                            cheng_nuo.resolve(Uri.fromFile(ben_di_destination).toString())
                        } catch (e: Exception) { wen_jian?.delete(); cheng_nuo.reject("COVER_READ", e.message, e) }
                    }
                    return
                }
                if (requestCode != folder_qing_qiu) return
                val cheng_nuo = folder_cheng_nuo ?: return
                folder_cheng_nuo = null
                val di_zhi = data?.data
                if (resultCode != Activity.RESULT_OK || di_zhi == null) { cheng_nuo.resolve(null); return }
                try {
                    shang_xia_wen.contentResolver.takePersistableUriPermission(di_zhi, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                    val fu_ji = DocumentsContract.buildDocumentUriUsingTree(di_zhi, DocumentsContract.getTreeDocumentId(di_zhi))
                    var ming_cheng = DocumentsContract.getTreeDocumentId(di_zhi)
                    shang_xia_wen.contentResolver.query(fu_ji, arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor -> if (cursor.moveToFirst()) ming_cheng = cursor.getString(0) }
                    cheng_nuo.resolve(Arguments.createMap().apply { putString("uri", di_zhi.toString()); putString("name", ming_cheng) })
                } catch (e: Exception) { cheng_nuo.reject("FOLDER_ACCESS", e.message, e) }
            }
        })
    }
    @ReactMethod fun chooseCover(cheng_nuo: Promise) {
        val ben_di_activity = currentActivity ?: run { cheng_nuo.reject("NO_ACTIVITY", "请在应用前台选择图片"); return }
        if (feng_mian_cheng_nuo != null) { cheng_nuo.reject("COVER_BUSY", "图片选择器已打开"); return }
        feng_mian_cheng_nuo = cheng_nuo
        try {
            ben_di_activity.startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*")
                .addCategory(Intent.CATEGORY_OPENABLE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), feng_mian_qing_qiu)
        } catch (e: Exception) { feng_mian_cheng_nuo = null; cheng_nuo.reject("COVER_OPEN", e.message, e) }
    }
    @ReactMethod fun chooseFolder(cheng_nuo: Promise) {
        val ben_di_activity = currentActivity ?: run { cheng_nuo.reject("NO_ACTIVITY", "请在应用前台选择文件夹"); return }
        if (folder_cheng_nuo != null) { cheng_nuo.reject("FOLDER_BUSY", "文件夹选择器已打开"); return }
        folder_cheng_nuo = cheng_nuo
        try {
            ben_di_activity.startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION), folder_qing_qiu)
        } catch (e: Exception) { folder_cheng_nuo = null; cheng_nuo.reject("FOLDER_OPEN", e.message, e) }
    }
    @ReactMethod fun start(url: String, filename: String, title: String, ben_di_tree: String, cheng_nuo: Promise) {
        try {
            val di_zhi = Uri.parse(url)
            require(di_zhi.scheme in setOf("https", "http")) { "音源没有返回可下载的 HTTP 文件" }
            require(DocumentsContract.isTreeUri(Uri.parse(ben_di_tree))) { "请先选择保存文件夹" }
            val clean = filename.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), "_").take(180)
            require(clean.isNotBlank() && clean != "." && clean != "..") { "文件名无效" }
            val qing_qiu = DownloadManager.Request(di_zhi).setTitle(title).setDescription("MusicPlus 音乐下载")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .addRequestHeader("User-Agent", "Mozilla/5.0")
                .setDestinationInExternalFilesDir(shang_xia_wen, Environment.DIRECTORY_DOWNLOADS, "${System.currentTimeMillis()}_$clean")
            val biao_shi_id = guan_li_qi.enqueue(qing_qiu)
            MusicDownloads.remember(shang_xia_wen, biao_shi_id, ben_di_tree, clean)
            cheng_nuo.resolve(biao_shi_id.toDouble())
        } catch (e: Exception) { cheng_nuo.reject("DOWNLOAD_START", e.message, e) }
    }
    @ReactMethod fun query(biao_shi_id: Double, cheng_nuo: Promise) {
        MusicDownloads.worker.execute {
            try {
                fun completed(di_zhi: Uri): WritableMap {
                    shang_xia_wen.contentResolver.openAssetFileDescriptor(di_zhi, "r").use { requireNotNull(it) { "下载文件已移走或无法读取" } }
                    return Arguments.createMap().apply { putInt("status", 8); putInt("reason", 0); putDouble("bytes", 0.0); putDouble("total", 0.0); putString("uri", di_zhi.toString()) }
                }
                val exported = MusicDownloads.exported(shang_xia_wen, biao_shi_id.toLong())
                if (exported != null) { cheng_nuo.resolve(completed(exported)); return@execute }
                guan_li_qi.query(DownloadManager.Query().setFilterById(biao_shi_id.toLong())).use { cursor ->
                    if (!cursor.moveToFirst()) { cheng_nuo.reject("DOWNLOAD_MISSING", "下载任务不存在"); return@execute }
                    val zhuang_tai = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                    if (zhuang_tai == DownloadManager.STATUS_SUCCESSFUL) {
                        val ben_di_destination = MusicDownloads.export(shang_xia_wen, biao_shi_id.toLong()) ?: throw IllegalStateException("保存到所选文件夹失败")
                        cheng_nuo.resolve(completed(ben_di_destination)); return@execute
                    }
                    cheng_nuo.resolve(Arguments.createMap().apply {
                        putInt("status", zhuang_tai)
                        putInt("reason", cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)))
                        putDouble("bytes", cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)).toDouble())
                        putDouble("total", cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)).toDouble())
                    })
                }
            } catch (e: Exception) { cheng_nuo.reject("DOWNLOAD_QUERY", "文件不可访问，请检查保存位置与权限：${e.message}", e) }
        }
    }
    @ReactMethod fun cancel(biao_shi_id: Double, cheng_nuo: Promise) {
        try { guan_li_qi.remove(biao_shi_id.toLong()); MusicDownloads.forget(shang_xia_wen, biao_shi_id.toLong()); cheng_nuo.resolve(null) } catch (e: Exception) { cheng_nuo.reject("DOWNLOAD_CANCEL", e.message, e) }
    }
    @ReactMethod fun open(biao_shi_id: Double, cheng_nuo: Promise) {
        try {
            val di_zhi = MusicDownloads.exported(shang_xia_wen, biao_shi_id.toLong()) ?: throw IllegalStateException("下载尚未保存完成")
            val yi_tu = Intent(Intent.ACTION_VIEW).setDataAndType(di_zhi, shang_xia_wen.contentResolver.getType(di_zhi) ?: "audio/*")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            shang_xia_wen.startActivity(yi_tu)
            cheng_nuo.resolve(null)
        } catch (e: Exception) { cheng_nuo.reject("DOWNLOAD_OPEN", e.message, e) }
    }
}
