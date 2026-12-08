package com.onehope.cartridge

import android.annotation.SuppressLint
import android.Manifest
import android.content.pm.PackageManager
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.wifi.WifiNetworkSpecifier
import android.os.Build
import android.os.Bundle
import android.os.PatternMatcher
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject

/**
 * One Hope party cartridge shell.
 *
 * The ESP32 cartridge makes a Wi-Fi network named "OneHope-XXXX" (password "letsplay") and serves the
 * game at http://192.168.4.1/. This app joins that network with one tap, shows the game full screen,
 * and gives the page vibration through window.OneHopeApp.vibrate(ms).
 *
 * The game page is also bundled in the APK, so same-screen play works with no cartridge at all, and a
 * laptop host (Nic's Node server) can be used during development.
 */
class MainActivity : ComponentActivity() {

    companion object {
        const val SSID_PREFIX = "OneHope-"
        const val PASSPHRASE = "letsplay"
        const val CARTRIDGE_BASE = "http://192.168.4.1/"
        const val CARTRIDGE_URL = CARTRIDGE_BASE + "?join"
        const val LAUNCHER_URL = "file:///android_asset/launcher.html"
        const val BUNDLED_GAME_URL = "file:///android_asset/game/index.html"
        const val PREFS = "onehope"
    }

    private lateinit var web: WebView
    private lateinit var connectivity: ConnectivityManager
    private var wifiCallback: ConnectivityManager.NetworkCallback? = null
    private var boundNetwork: Network? = null
    private var currentTarget: String? = null   // URL of the game we meant to load (null = launcher)
    private var status = "idle"                  // idle | searching | connected | error
    private var statusMessage = ""
    private val wifiPermission = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (hasWifiPermission()) connectCartridge()
        else showLauncher("error", "Allow Wi-Fi discovery to find the cartridge, or join its network in Android settings and open http://192.168.4.1 in your browser.")
    }

    private fun requiredWifiPermission() = if (Build.VERSION.SDK_INT >= 33)
        Manifest.permission.NEARBY_WIFI_DEVICES else Manifest.permission.ACCESS_FINE_LOCATION

    private fun hasWifiPermission() = checkSelfPermission(requiredWifiPermission()) == PackageManager.PERMISSION_GRANTED

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        connectivity = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

        web = WebView(this)
        setContentView(web)
        goFullscreen()

        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = true
            useWideViewPort = true
            loadWithOverviewMode = true
            textZoom = 100
        }
        web.setBackgroundColor(0xFF0A0626.toInt())
        web.addJavascriptInterface(Bridge(), "OneHopeApp")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = false

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame && request.url.toString() != LAUNCHER_URL) {
                    showLauncher("error", "Couldn't reach ${request.url.host ?: "the game"}. Check the Wi-Fi and try again.")
                }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    web.url == LAUNCHER_URL -> finish()
                    // Back from any game returns directly to the party cartridge launcher.
                    else -> showLauncher("idle", "")
                }
            }
        })

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else showLauncher("idle", "")
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) goFullscreen()
    }

    override fun onDestroy() {
        releaseWifi()
        web.destroy()
        super.onDestroy()
    }

    // ------------------------------------------------------------------ screens

    private fun goFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            hide(WindowInsetsCompat.Type.systemBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
    }

    private fun showLauncher(newStatus: String, message: String) {
        status = newStatus
        statusMessage = message
        currentTarget = null
        if (web.url == LAUNCHER_URL) pushStatus() else web.loadUrl(LAUNCHER_URL)
    }

    /** Tell launcher.html what is going on (it polls OneHopeApp.status() and also listens for this). */
    private fun pushStatus() {
        val json = JSONObject.quote(statusJson())
        web.evaluateJavascript("window.onAppStatus && window.onAppStatus(JSON.parse($json))", null)
    }

    private fun statusJson(): String = JSONObject()
        .put("status", status)
        .put("message", statusMessage)
        .put("host", prefs().getString("host", "") ?: "")
        .put("version", BuildConfigVersion.NAME)
        .put("canAutoJoin", Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
        .toString()

    private fun loadGame(url: String) {
        currentTarget = url
        status = "connected"
        web.loadUrl(url)
    }

    // ------------------------------------------------------------------ cartridge Wi-Fi

    private fun connectCartridge(resumeGame: Boolean = false) {
        releaseWifi()
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            // Android 9 and older: the player joins OneHope-XXXX in Wi-Fi settings, then we just load the page.
            loadGame(CARTRIDGE_URL)
            return
        }
        if (!hasWifiPermission()) {
            val permissions = if (Build.VERSION.SDK_INT < 33)
                arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION, requiredWifiPermission())
                else arrayOf(requiredWifiPermission())
            wifiPermission.launch(permissions)
            return
        }
        if (!resumeGame) showLauncher("searching", "Looking for a OneHope cartridge… Tap it in the box that pops up.")
        val specifier = WifiNetworkSpecifier.Builder()
            .setSsidPattern(PatternMatcher(SSID_PREFIX, PatternMatcher.PATTERN_PREFIX))
            .setWpa2Passphrase(PASSPHRASE)
            .build()
        val request = NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .setNetworkSpecifier(specifier)
            .build()
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                runOnUiThread {
                    if (wifiCallback !== this) return@runOnUiThread
                    boundNetwork = network
                    connectivity.bindProcessToNetwork(network)
                    Log.i("OneHopeWiFi", "Cartridge available, game already open=${currentTarget == CARTRIDGE_URL}")
                    status = "connected"
                    statusMessage = ""
                    if (currentTarget != CARTRIDGE_URL) loadGame(CARTRIDGE_URL)
                }
            }

            override fun onUnavailable() {
                runOnUiThread {
                    if (wifiCallback !== this) return@runOnUiThread
                    if (currentTarget == CARTRIDGE_URL) {
                        Toast.makeText(this@MainActivity, "Game still open. Rejoin OneHope Wi-Fi in Android settings to reconnect.", Toast.LENGTH_LONG).show()
                    } else showLauncher("error", "No cartridge found. Make sure it's powered on and close by.")
                }
            }

            override fun onLost(network: Network) {
                runOnUiThread {
                    if (wifiCallback !== this || network != boundNetwork) return@runOnUiThread
                    connectivity.bindProcessToNetwork(null)
                    boundNetwork = null
                    status = "reconnecting"
                    Log.w("OneHopeWiFi", "Cartridge link lost; retaining game while waiting for Wi-Fi")
                    web.postDelayed({
                        if (wifiCallback === this && boundNetwork == null && currentTarget == CARTRIDGE_URL) {
                            Log.i("OneHopeWiFi", "Requesting cartridge Wi-Fi again for the active game")
                            connectCartridge(resumeGame = true)
                        }
                    }, 6000)
                }
            }
        }
        wifiCallback = callback
        try {
            connectivity.requestNetwork(request, callback)
        } catch (e: Exception) {
            wifiCallback = null
            if (resumeGame) Log.w("OneHopeWiFi", "Android declined the reconnect request", e)
            else showLauncher("error", "Android blocked the Wi-Fi request: ${e.message}")
        }
    }

    private fun releaseWifi() {
        wifiCallback?.let { runCatching { connectivity.unregisterNetworkCallback(it) } }
        wifiCallback = null
        if (boundNetwork != null) connectivity.bindProcessToNetwork(null)
        boundNetwork = null
    }

    // ------------------------------------------------------------------ helpers

    private fun prefs() = getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun vibrate(ms: Long) {
        val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
        if (vibrator == null || !vibrator.hasVibrator()) return
        vibrator.vibrate(VibrationEffect.createOneShot(ms.coerceIn(1L, 1000L), VibrationEffect.DEFAULT_AMPLITUDE))
    }

    private fun normalizeHost(raw: String): String {
        var url = raw.trim()
        if (url.isEmpty()) return url
        val bareHost = url.substringBefore("/").substringBefore(":")
        val isLocalIp = Regex("""^\d{1,3}(\.\d{1,3}){3}$""").matches(bareHost) || bareHost == "localhost"
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            // A laptop on the same Wi-Fi speaks plain HTTP on port 8080; a public server (e.g. Render) uses HTTPS.
            url = if (isLocalIp) "http://$url" else "https://$url"
        }
        val afterScheme = url.substringAfter("://")
        if (isLocalIp && !afterScheme.substringBefore("/").contains(":")) url = url.replaceFirst(afterScheme.substringBefore("/"), afterScheme.substringBefore("/") + ":8080")
        if (!url.contains("?") && !url.contains("#") && !url.endsWith("/")) url += "/"
        return url
    }

    /** Called from JavaScript (game page and launcher). Methods run on a WebView thread, so hop to the UI thread. */
    inner class Bridge {
        @JavascriptInterface
        fun vibrate(ms: Int) = this@MainActivity.vibrate(ms.toLong())

        @JavascriptInterface
        fun status(): String = statusJson()

        @JavascriptInterface
        fun connectCartridge() = runOnUiThread { this@MainActivity.connectCartridge() }

        @JavascriptInterface
        fun joinCartridgeParty() = runOnUiThread {
            val wifi = connectivity.allNetworks.filter {
                connectivity.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
            }
            showLauncher("searching", "Opening the cartridge lobby…")
            Thread {
                val cartridge = wifi.firstOrNull { network ->
                    runCatching {
                        val connection = network.openConnection(java.net.URL(CARTRIDGE_BASE + "cartridge.json")) as java.net.HttpURLConnection
                        try {
                            connection.connectTimeout = 1200
                            connection.readTimeout = 1200
                            connection.instanceFollowRedirects = false
                            connection.useCaches = false
                            connection.inputStream.bufferedReader().use { JSONObject(it.readText()).optString("chip") == "ESP32-S3" }
                        } finally { connection.disconnect() }
                    }.getOrDefault(false)
                }
                runOnUiThread {
                    if (isDestroyed || status != "searching" || web.url != LAUNCHER_URL) return@runOnUiThread
                    if (cartridge != null && connectivity.bindProcessToNetwork(cartridge)) {
                        boundNetwork = cartridge
                        loadGame(CARTRIDGE_URL)
                    } else connectCartridge()
                }
            }.start()
        }

        @JavascriptInterface
        fun playOnThisPhone() = runOnUiThread { releaseWifi(); loadGame(BUNDLED_GAME_URL) }

        @JavascriptInterface
        fun useHost(raw: String) = runOnUiThread {
            val url = normalizeHost(raw)
            if (url.isEmpty()) {
                showLauncher("error", "Type the laptop address first, like 192.168.1.20")
            } else {
                prefs().edit().putString("host", url).apply()
                releaseWifi()
                loadGame(url)
            }
        }

        @JavascriptInterface
        fun forgetHost() = runOnUiThread {
            prefs().edit().remove("host").apply()
            showLauncher("idle", "")
        }

        @JavascriptInterface
        fun showLauncher() = runOnUiThread { this@MainActivity.showLauncher("idle", "") }

        @JavascriptInterface
        fun isApp(): Boolean = true
    }
}

/** Kept separate so the launcher can show the version without enabling BuildConfig generation. */
object BuildConfigVersion {
    const val NAME = "0.1.0"
}
