package io.github.jasminekje.ledger;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 읽은 결제 문자와 알림을 사용자가 확인할 때까지 폰 안에만 모아 둔다. */
final class Inbox {

    static final String SMS = "sms";
    static final String PAY = "pay";
    static final String MSG = "msg";
    static final String CARD = "card";
    static final String SHARE = "share";

    private static final int MAX = 300;
    private static final int MAX_SEEN = 200;
    private static final long SAME_MS = 10 * 60 * 1000L;
    private static final Pattern AMOUNT = Pattern.compile("\\d[\\d,]*\\s*원|[₩￦]\\s*\\d|(^|\\n)\\s*\\d{1,3}(,\\d{3})+\\s*($|\\n)");
    private static final Pattern WORD = Pattern.compile("승인|결제|출금|입금|취소|사용");
    private static final Pattern NOT_PAY = Pattern.compile("인증번호|\\(광고\\)|결제\\s*예정|명세서");

    private static Runnable listener;

    private Inbox() {}

    static synchronized void setListener(Runnable r) {
        listener = r;
    }

    private static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences("inbox", Context.MODE_PRIVATE);
    }

    private static JSONArray read(Context c, String key) {
        try {
            return new JSONArray(prefs(c).getString(key, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    /** 사용자가 앱 설정에서 켰는지. 기본은 꺼짐. */
    static boolean isOn(Context c, String kind) {
        return c.getSharedPreferences("read", Context.MODE_PRIVATE).getBoolean(kind, false);
    }

    static void setOn(Context c, String kind, boolean on) {
        c.getSharedPreferences("read", Context.MODE_PRIVATE).edit().putBoolean(kind, on).commit();
    }

    /** 알림을 못 읽을 때 원인을 찾기 위한 기록. 어느 앱인지, 언제인지, 읽었는지만 남기고 내용은 남기지 않는다. */
    static void setLast(Context c, String source, long at, boolean ok) {
        c.getSharedPreferences("last", Context.MODE_PRIVATE).edit().putString("src", source).putLong("at", at).putBoolean("ok", ok).commit();
    }

    static SharedPreferences last(Context c) {
        return c.getSharedPreferences("last", Context.MODE_PRIVATE);
    }

    static boolean isPayment(String source, String text) {
        if (NOT_PAY.matcher(text).find() || !AMOUNT.matcher(text).find()) return false;
        return PAY.equals(source) || WORD.matcher(text).find();
    }

    /** 중복 확인용 글은 10분이 지나면 버린다. */
    private static void forgetOld(Context c) {
        try {
            long now = System.currentTimeMillis();
            JSONArray seen = read(c, "seen");
            JSONArray recent = new JSONArray();
            for (int i = 0; i < seen.length(); i++) {
                if (Math.abs(now - seen.getJSONObject(i).getLong("at")) < SAME_MS) recent.put(seen.get(i));
            }
            if (recent.length() != seen.length()) prefs(c).edit().putString("seen", recent.toString()).commit();
        } catch (JSONException e) {
            prefs(c).edit().remove("seen").commit();
        }
    }

    static synchronized JSONArray list(Context c) {
        forgetOld(c);
        return read(c, "items");
    }

    static void add(Context c, String source, String text, long at) {
        // 직접 공유한 글은 사용자가 고른 것이라 결제 문자인지 가리지 않는다
        if (text == null || text.trim().isEmpty() || text.length() > 2000) return;
        if (!SHARE.equals(source) && !isPayment(source, text)) return;
        Runnable notify;
        synchronized (Inbox.class) {
            try {
                // 같은 문자가 SMS와 메시지 앱 알림으로 두 번 들어오는 경우를 거른다
                String norm = text.replaceAll("\\s|\\[Web발신\\]", "");
                JSONArray seen = read(c, "seen");
                JSONArray recent = new JSONArray();
                for (int i = 0; i < seen.length(); i++) {
                    JSONObject s = seen.getJSONObject(i);
                    String o = s.getString("n");
                    if (Math.abs(at - s.getLong("at")) >= SAME_MS) continue;
                    recent.put(s);
                    if ((o.contains(norm) || norm.contains(o))) return;
                }
                recent.put(new JSONObject().put("n", norm).put("at", at));
                JSONArray items = read(c, "items");
                items.put(new JSONObject().put("id", UUID.randomUUID().toString()).put("src", source).put("text", text).put("at", at));
                prefs(c).edit().putString("seen", tail(recent, MAX_SEEN).toString()).putString("items", tail(items, MAX).toString()).commit();
            } catch (JSONException e) {
                return;
            }
            notify = listener;
        }
        if (notify != null) notify.run();
    }

    static synchronized void remove(Context c, List<String> ids) throws JSONException {
        Set<String> gone = new HashSet<>(ids);
        JSONArray items = read(c, "items");
        JSONArray keep = new JSONArray();
        for (int i = 0; i < items.length(); i++) {
            JSONObject o = items.getJSONObject(i);
            if (!gone.contains(o.getString("id"))) keep.put(o);
        }
        prefs(c).edit().putString("items", keep.toString()).commit();
    }

    private static JSONArray tail(JSONArray a, int max) throws JSONException {
        if (a.length() <= max) return a;
        JSONArray out = new JSONArray();
        for (int i = a.length() - max; i < a.length(); i++) out.put(a.get(i));
        return out;
    }
}
