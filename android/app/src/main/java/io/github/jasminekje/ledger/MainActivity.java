package io.github.jasminekje.ledger;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LedgerPlugin.class);
        super.onCreate(savedInstanceState);
        // 뒤로 가기: 열린 창을 닫고, 닫을 게 없으면 앱을 내린다
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    if (getBridge() == null) {
                        moveTaskToBack(true);
                        return;
                    }
                    getBridge()
                        .getWebView()
                        .evaluateJavascript("!!(window.ledgerBack && window.ledgerBack())", (handled) -> {
                            if (!"true".equals(handled)) moveTaskToBack(true);
                        });
                }
            }
        );
    }

    /** 앱을 처음 열 때도 BridgeActivity가 이 메서드를 부른다. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeShared(intent);
    }

    private void takeShared(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        intent.setAction(Intent.ACTION_MAIN); // 같은 공유를 두 번 넣지 않는다
        if (text != null) Inbox.add(this, Inbox.SHARE, text.toString(), System.currentTimeMillis());
    }
}
