# The WebView JS bridge: R8 must not rename @JavascriptInterface methods or the
# JS calls (TumbuhAndroid.copyText / saveText) break silently.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
