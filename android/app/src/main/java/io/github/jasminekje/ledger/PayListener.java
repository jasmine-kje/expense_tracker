package io.github.jasminekje.ledger;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * 삼성월렛, 신한 SOL페이, 메시지 앱 알림만 본다. 다른 앱의 알림은 내용을 읽지 않고 넘긴다.
 * 메시지 앱을 보는 이유: 긴 문자(LMS)와 채팅+(RCS)는 SMS 수신 방식으로 들어오지 않는다.
 */
public class PayListener extends NotificationListenerService {

    private static String sourceOf(String pkg) {
        switch (pkg) {
            case "com.samsung.android.spay":
                return Inbox.PAY;
            case "com.shcard.smartpay": // 신한 SOL페이
                return Inbox.CARD;
            case "com.samsung.android.messaging":
            case "com.google.android.apps.messaging":
                return Inbox.MSG;
            default:
                return null;
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        String source = sourceOf(sbn.getPackageName());
        if (source == null || !Inbox.isOn(this, "noti")) return;
        Notification n = sbn.getNotification();
        if (n == null || n.extras == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle x = n.extras;
        String text = str(x.getCharSequence(Notification.EXTRA_TEXT));
        String big = str(x.getCharSequence(Notification.EXTRA_BIG_TEXT));
        if (big.length() > text.length()) text = big;
        // 메시지 앱의 제목은 보낸 사람이라 뺀다
        if (Inbox.PAY.equals(source)) text = str(x.getCharSequence(Notification.EXTRA_TITLE)) + "\n" + text;
        text = text.trim();
        Inbox.setLast(this, source, sbn.getPostTime(), Inbox.isPayment(source, text));
        Inbox.add(this, source, text, sbn.getPostTime());
    }

    private static String str(CharSequence c) {
        return c == null ? "" : c.toString();
    }
}
