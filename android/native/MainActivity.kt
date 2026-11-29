package com.wdownloader.android

import android.content.Intent
import android.os.Bundle

class MainActivity : TauriActivity() {
    private val shared = java.util.concurrent.atomic.AtomicReference<String?>()

    override fun onCreate(savedInstanceState: Bundle?) {
        receive(intent)
        super.onCreate(savedInstanceState)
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

    internal fun takeSharedLink(): String? = shared.getAndSet(null)
}
