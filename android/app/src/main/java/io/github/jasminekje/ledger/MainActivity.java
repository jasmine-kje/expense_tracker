package io.github.jasminekje.ledger;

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
}
