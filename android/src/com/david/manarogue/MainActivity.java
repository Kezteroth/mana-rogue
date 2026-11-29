package com.david.manarogue;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.graphics.Color;
import android.view.ViewGroup;

public class MainActivity extends Activity {
 private WebView view;
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().setStatusBarColor(Color.rgb(16,24,20));
  getWindow().setNavigationBarColor(Color.rgb(12,18,17));
  view=new WebView(this);view.setBackgroundColor(Color.rgb(12,18,17));
  view.setLayoutParams(new ViewGroup.LayoutParams(-1,-1));
  view.setFitsSystemWindows(true);
  WebSettings settings=view.getSettings();
  settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(true);settings.setAllowContentAccess(false);
  settings.setMediaPlaybackRequiresUserGesture(true);
  settings.setBuiltInZoomControls(false);settings.setDisplayZoomControls(false);
  settings.setTextZoom(100);
  view.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    return !r.getUrl().toString().startsWith("file:///android_asset/");
   }
  });
  setContentView(view);
  view.loadUrl("file:///android_asset/index.html");
 }
 @Override public void onBackPressed(){view.evaluateJavascript("window.MRBack&&MRBack()",null);}
 @Override protected void onPause(){view.evaluateJavascript("window.MRSave&&MRSave()",null);view.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();if(view!=null)view.onResume();}
}
