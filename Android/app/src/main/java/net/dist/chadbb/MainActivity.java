package net.dist.chadbb;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.*;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

public final class MainActivity extends Activity {
    private static final String HOME="https://appassets.androidplatform.net/assets/index.html";
    private static final int EXPORT=7;
    private WebView web;
    private File temp;

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        temp=new File(getCacheDir(),"workout-export.csv");
        if(state==null) temp.delete();
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(0xff101110);
        web=new WebView(this);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        web.setBackgroundColor(0xff101110);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view,wi)->{
                Insets in=wi.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(in.left,in.top,in.right,in.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                if(request.isForMainFrame() && HOME.equals(request.getUrl().toString()) && "GET".equals(request.getMethod())){
                    try{return new WebResourceResponse("text/html","utf-8",getAssets().open("index.html"));}
                    catch(IOException e){runOnUiThread(()->toast("The workout file is missing."));}
                }
                return new WebResourceResponse("text/plain","utf-8",404,"Unavailable",null,new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                String url=request.getUrl().toString();
                if(HOME.equals(url) && request.isForMainFrame())return false;
                if(request.hasGesture() && ("https://movekit.com/".equals(url) || "https://creativecommons.org/licenses/by/4.0/".equals(url))){
                    try{startActivity(new Intent(Intent.ACTION_VIEW,request.getUrl()));}
                    catch(android.content.ActivityNotFoundException e){toast("No browser is available.");}
                }
                return true;
            }
        });
        web.addJavascriptInterface(new WorkoutExport(),"ChadAndroid");
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
        web.loadUrl(HOME);
    }
    private void toast(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    public final class WorkoutExport {
        @JavascriptInterface public void saveCSV(String csv){
            if(csv==null || !csv.startsWith("\"Time (UTC)\",\"Workout\",") || csv.length()>8388608){
                runOnUiThread(()->toast("Could not export this log."));return;
            }
            runOnUiThread(()->{
                if(!HOME.equals(web.getUrl()) || isFinishing())return;
                try{
                    try(OutputStream stream=new FileOutputStream(temp)){
                        stream.write(("\ufeff"+csv).getBytes(StandardCharsets.UTF_8));
                    }
                    Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("text/csv").putExtra(Intent.EXTRA_TITLE,"ChadBB-"+LocalDate.now()+".csv");
                    startActivityForResult(intent,EXPORT);
                }catch(Exception e){temp.delete();toast("Could not start the file picker.");}
            });
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code!=EXPORT)return;
        try{
            if(result!=RESULT_OK || data==null || data.getData()==null)return;
            Uri dest=data.getData();
            if(!"content".equals(dest.getScheme()))throw new IOException();
            try(InputStream source=new FileInputStream(temp);OutputStream target=getContentResolver().openOutputStream(dest,"wt")){
                if(target==null)throw new IOException();
                byte[] chunk=new byte[16384];int n;
                while((n=source.read(chunk))!=-1)target.write(chunk,0,n);
            }
            toast("Saved workout log.");
        }catch(Exception e){toast("Export failed. Please try again.");}
        finally{temp.delete();}
    }
    private void back(){
        web.evaluateJavascript("(function(){const d=document.querySelector('dialog[open]');if(!d)return false;d.close();return true;})()",
            closed->{if(!"true".equals(closed))moveTaskToBack(true);});
    }
    @Override public void onBackPressed(){back();}
    @Override protected void onPause(){web.evaluateJavascript("document.querySelectorAll('video').forEach(v=>v.pause())",null);web.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();web.onResume();}
    @Override protected void onDestroy(){web.removeJavascriptInterface("ChadAndroid");web.destroy();super.onDestroy();}
}
