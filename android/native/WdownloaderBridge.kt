package com.wdownloader.android

import android.app.Activity
import android.app.DownloadManager
import android.content.ContentValues
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import com.yausername.ffmpeg.FFmpeg
import com.yausername.youtubedl_android.YoutubeDL
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer

@InvokeArg
internal class ExportArgs {
    lateinit var source: String
    lateinit var name: String
}

@InvokeArg
internal class ImportArgs {
    lateinit var uri: String
    lateinit var destination: String
}

@InvokeArg
internal class LinkArgs {
    lateinit var url: String
}

@InvokeArg
internal class SessionFileArgs {
    lateinit var uri: String
}

@InvokeArg
internal class ThemeArgs {
    var dark: Boolean = true
}

@TauriPlugin
class WdownloaderBridge(private val host: Activity) : Plugin(host) {
    private val worker = java.util.concurrent.Executors.newSingleThreadExecutor()

    private fun work(invoke: Invoke, action: () -> JSObject) {
        worker.execute {
            try {
                invoke.resolve(action())
            } catch (error: Exception) {
                invoke.reject(error.localizedMessage ?: "Android operation failed")
            }
        }
    }

    @Command
    fun tools(invoke: Invoke) = work(invoke) {
        YoutubeDL.getInstance().init(host)
        FFmpeg.getInstance().init(host)
        val native = File(host.applicationInfo.nativeLibraryDir)
        val base = File(host.noBackupFilesDir, YoutubeDL.baseName)
        val packages = File(base, "packages")
        val python = File(packages, "python/usr")
        JSObject().apply {
            put("python", File(native, "libpython.so").path)
            put("extractor", File(base, "${YoutubeDL.ytdlpDirName}/${YoutubeDL.ytdlpBin}").path)
            put("ffmpeg", File(native, "libffmpeg.so").path)
            put("ffprobe", File(native, "libffprobe.so").path)
            put("quickjs", File(native, "libqjs.so").path)
            put("pythonHome", python.path)
            put("certificates", File(python, "etc/tls/cert.pem").path)
            put("libraryPath", File(python, "lib").path + ":" + File(packages, "ffmpeg/usr/lib").path)
            put("temp", host.cacheDir.path)
        }
    }

    @Command
    fun exportFile(invoke: Invoke) = work(invoke) {
        val args = invoke.parseArgs(ExportArgs::class.java)
        val source = cacheFile(args.source)
        val name = File(args.name).name
        val kind = MimeTypeMap.getSingleton()
            .getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase())
            ?: "application/octet-stream"
        val resolver = host.contentResolver
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, kind)
            put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Wdownloader")
            put(MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            ?: error("Could not create a file in Downloads")
        try {
            val stream = resolver.openOutputStream(uri) ?: error("Could not open Downloads file")
            stream.use { target -> source.inputStream().use { it.copyTo(target, 128 * 1024) } }
            values.clear()
            values.put(MediaStore.MediaColumns.IS_PENDING, 0)
            check(resolver.update(uri, values, null, null) == 1)
        } catch (error: Exception) {
            resolver.delete(uri, null, null)
            throw error
        }
        val actualName = resolver.query(uri, arrayOf(MediaStore.MediaColumns.DISPLAY_NAME), null, null, null)
            ?.use { cursor -> if (cursor.moveToFirst()) cursor.getString(0) else null } ?: name
        JSObject().apply { put("uri", uri.toString()); put("name", actualName) }
    }

    @Command
    fun importFile(invoke: Invoke) = work(invoke) {
        val args = invoke.parseArgs(ImportArgs::class.java)
        val uri = Uri.parse(args.uri)
        require(uri.scheme == "content" && uri.authority == "media")
        val destination = cacheFile(args.destination)
        try {
            val stream = host.contentResolver.openInputStream(uri) ?: error("The file is unavailable")
            stream.use { source -> destination.outputStream().use { source.copyTo(it, 128 * 1024) } }
        } catch (error: Exception) {
            destination.delete()
            throw error
        }
        JSObject()
    }

    @Command
    fun readSessionFile(invoke: Invoke) = work(invoke) {
        val message = "Нужен файл cookies.txt в формате Netscape для выбранной платформы."
        val uri = Uri.parse(invoke.parseArgs(SessionFileArgs::class.java).uri)
        require(uri.scheme == "content") { message }
        val bytes = ByteArrayOutputStream()
        try {
            val stream = host.contentResolver.openInputStream(uri) ?: error(message)
            stream.use { input ->
                val buffer = ByteArray(8192)
                while (true) {
                    val size = input.read(buffer)
                    if (size == -1) break
                    require(bytes.size() + size <= 5 * 1024 * 1024) { message }
                    bytes.write(buffer, 0, size)
                }
            }
            val text = Charsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes.toByteArray())).toString()
            JSObject().apply { put("text", text) }
        } catch (_: Exception) {
            error(message)
        }
    }

    @Command
    fun openDownloads(invoke: Invoke) {
        try {
            host.startActivity(Intent(DownloadManager.ACTION_VIEW_DOWNLOADS))
            invoke.resolve()
        } catch (error: Exception) {
            invoke.reject(error.localizedMessage ?: "Downloads is unavailable")
        }
    }

    @Command
    fun openLink(invoke: Invoke) {
        try {
            val uri = Uri.parse(invoke.parseArgs(LinkArgs::class.java).url)
            require(uri.scheme == "https" || uri.scheme == "http")
            host.startActivity(Intent(Intent.ACTION_VIEW, uri))
            invoke.resolve()
        } catch (error: Exception) {
            invoke.reject(error.localizedMessage ?: "Browser is unavailable")
        }
    }

    @Command
    fun openYoutube(invoke: Invoke) {
        val uri = Uri.parse(invoke.parseArgs(LinkArgs::class.java).url)
        if (uri.scheme != "https" || uri.host != "www.youtube.com" || uri.path != "/watch") {
            invoke.reject("Нужна ссылка на YouTube.")
            return
        }
        host.runOnUiThread {
            val intent = Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)
            try {
                try {
                    host.startActivity(Intent(intent).setPackage("com.google.android.youtube"))
                } catch (_: ActivityNotFoundException) {
                    host.startActivity(intent)
                }
                invoke.resolve()
            } catch (_: ActivityNotFoundException) {
                invoke.reject("Не удалось открыть ссылку YouTube.")
            }
        }
    }

    @Command
    fun systemBars(invoke: Invoke) {
        val dark = invoke.parseArgs(ThemeArgs::class.java).dark
        host.runOnUiThread {
            (host as MainActivity).applySystemTheme(dark)
            invoke.resolve()
        }
    }

    @Command
    fun takeSharedLink(invoke: Invoke) {
        val link = (host as MainActivity).takeSharedLink()
        invoke.resolve(JSObject().apply { put("text", link ?: "") })
    }

    @Command
    fun readClipboard(invoke: Invoke) {
        val clipboard = host.getSystemService(android.content.ClipboardManager::class.java)
        val text = clipboard.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.text
        invoke.resolve(JSObject().apply { put("text", text?.toString() ?: "") })
    }

    @Command
    fun writeClipboard(invoke: Invoke) {
        val text = invoke.parseArgs(LinkArgs::class.java).url
        host.getSystemService(android.content.ClipboardManager::class.java)
            .setPrimaryClip(android.content.ClipData.newPlainText("Wdownloader", text))
        invoke.resolve()
    }

    private fun cacheFile(path: String): File {
        val file = File(path).canonicalFile
        require(file.toPath().startsWith(host.cacheDir.canonicalFile.toPath()))
        return file
    }
}
