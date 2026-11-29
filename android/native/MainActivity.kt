package com.wdownloader.android

import android.content.Intent
import android.os.Bundle
import androidx.core.view.WindowCompat

class MainActivity : TauriActivity() {
    private val shared = java.util.concurrent.atomic.AtomicReference<String?>()

    override fun onCreate(savedInstanceState: Bundle?) {
        receive(intent)
        super.onCreate(savedInstanceState)
        applySystemTheme(true)
    }

    override fun onNewIntent(intent: Intent) {
        receive(intent)
        super.onNewIntent(intent)
    }

    private fun receive(intent: Intent?) {
        if (intent?.action != Intent.ACTION_SEND || intent.type != "text/plain") return
        intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.let(shared::set)
        intent.removeExtra(Intent.EXTRA_TEXT)
    }

    @Suppress("DEPRECATION")
    internal fun applySystemTheme(dark: Boolean) {
        val background = android.graphics.Color.parseColor(if (dark) "#1D1B19" else "#F4F0E9")
        window.statusBarColor = background
        window.navigationBarColor = background
        window.decorView.setBackgroundColor(background)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }

    internal fun takeSharedLink(): String? = shared.getAndSet(null)
}
