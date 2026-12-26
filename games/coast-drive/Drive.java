package games.vault.coastdrive;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

public class Drive extends Activity {
    private WebView game;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().getDecorView().setSystemUiVisibility(5894);
        game = new WebView(this);
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setAllowContentAccess(false);
        game.getSettings().setAllowUniversalAccessFromFileURLs(false);
        setContentView(game);
        game.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onPause() {
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
    }
}
