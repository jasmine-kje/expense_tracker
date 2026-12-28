package io.github.jasminekje.ledger;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.AtomicFile;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;

@CapacitorPlugin(name = "Ledger", permissions = { @Permission(alias = "sms", strings = { Manifest.permission.RECEIVE_SMS }) })
public class LedgerPlugin extends Plugin {

    private AtomicFile file;

    @Override
    public void load() {
        file = new AtomicFile(new File(getContext().getFilesDir(), "ledger.json"));
        Inbox.setListener(() -> notifyListeners("inbox", new JSObject()));
    }

    @Override
    protected void handleOnDestroy() {
        Inbox.setListener(null);
    }

    /** 저장된 기록 전체. 처음이면 빈 문자열. */
    @PluginMethod
    public void load(PluginCall call) {
        JSObject out = new JSObject();
        synchronized (this) {
            try {
                File base = file.getBaseFile();
                boolean any = base.exists() || new File(base.getPath() + ".bak").exists();
                out.put("data", any ? new String(file.readFully(), StandardCharsets.UTF_8) : "");
            } catch (IOException e) {
                call.reject("read failed", e);
                return;
            }
        }
        call.resolve(out);
    }

    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.isEmpty()) {
            call.reject("no data");
            return;
        }
        synchronized (this) {
            FileOutputStream s = null;
            try {
                s = file.startWrite();
                s.write(data.getBytes(StandardCharsets.UTF_8));
                file.finishWrite(s);
            } catch (IOException e) {
                if (s != null) file.failWrite(s);
                call.reject("write failed", e);
                return;
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void inbox(PluginCall call) {
        try {
            JSObject out = new JSObject();
            out.put("items", new JSArray(Inbox.list(getContext()).toString()));
            call.resolve(out);
        } catch (JSONException e) {
            call.reject("inbox failed", e);
        }
    }

    @PluginMethod
    public void ack(PluginCall call) {
        JSArray ids = call.getArray("ids", new JSArray());
        try {
            Inbox.remove(getContext(), ids.<String>toList());
            call.resolve();
        } catch (JSONException e) {
            call.reject("ack failed", e);
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(status());
    }

    private boolean granted(String kind) {
        if ("sms".equals(kind)) return getPermissionState("sms") == PermissionState.GRANTED;
        return NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName());
    }

    /** 스위치를 켰고 권한도 실제로 있을 때만 켜짐이다. 권한이 사라졌으면 스위치도 끈다. */
    private JSObject status() {
        JSObject out = new JSObject();
        JSObject allowed = new JSObject();
        for (String kind : new String[] { "sms", "noti" }) {
            boolean ok = granted(kind);
            if (!ok && Inbox.isOn(getContext(), kind)) Inbox.setOn(getContext(), kind, false);
            allowed.put(kind, ok);
            out.put(kind, ok && Inbox.isOn(getContext(), kind));
        }
        out.put("allowed", allowed);
        SharedPreferences l = Inbox.last(getContext());
        JSObject last = new JSObject();
        last.put("src", l.getString("src", ""));
        last.put("at", l.getLong("at", 0));
        last.put("ok", l.getBoolean("ok", false));
        out.put("last", last);
        return out;
    }

    /** 권한이 없으면 켜지 않는다. */
    @PluginMethod
    public void setRead(PluginCall call) {
        String kind = call.getString("kind", "");
        if (!"sms".equals(kind) && !"noti".equals(kind)) {
            call.reject("unknown kind");
            return;
        }
        Inbox.setOn(getContext(), kind, Boolean.TRUE.equals(call.getBoolean("on", false)) && granted(kind));
        call.resolve(status());
    }

    @PluginMethod
    public void requestSms(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) {
            call.resolve(status());
        } else {
            requestPermissionForAlias("sms", call, "smsResult");
        }
    }

    @PermissionCallback
    private void smsResult(PluginCall call) {
        call.resolve(status());
    }

    @PluginMethod
    public void openNotificationAccess(PluginCall call) {
        // 안드로이드 11부터는 이 앱의 알림 접근 화면을 바로 연다
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            try {
                Intent detail = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS);
                detail.putExtra(
                    Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME,
                    new ComponentName(getContext(), PayListener.class).flattenToString()
                );
                getActivity().startActivity(detail);
                call.resolve();
                return;
            } catch (RuntimeException e) {
                // 이 화면이 없는 폰은 전체 목록을 연다
            }
        }
        open(call, new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
    }

    @PluginMethod
    public void openAppInfo(PluginCall call) {
        open(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
    }

    private void open(PluginCall call, Intent intent) {
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("cannot open settings", e);
        }
    }

    /** 사용자가 고른 위치에 파일을 저장한다. */
    @PluginMethod
    public void exportFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(call.getString("mime", "text/plain"));
        intent.putExtra(Intent.EXTRA_TITLE, call.getString("name", "ledger.txt"));
        startActivityForResult(call, intent, "exportResult");
    }

    @ActivityCallback
    private void exportResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("cancelled", "CANCELLED");
            return;
        }
        try (OutputStream s = getContext().getContentResolver().openOutputStream(data.getData(), "wt")) {
            if (s == null) throw new IOException("no stream");
            s.write(call.getString("data", "").getBytes(StandardCharsets.UTF_8));
            call.resolve();
        } catch (IOException e) {
            call.reject("export failed", e);
        }
    }

    // ---- 구글 드라이브 백업: 사용자가 파일 선택 화면에서 고른 파일 하나에만 읽고 쓴다

    private static final int MAX_BACKUP = 50 * 1024 * 1024;
    private static final int READ_WRITE = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    private SharedPreferences drive() {
        return getContext().getSharedPreferences("drive", android.content.Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void driveStatus(PluginCall call) {
        SharedPreferences p = drive();
        JSObject out = new JSObject();
        out.put("linked", p.getString("uri", null) != null);
        out.put("name", p.getString("name", ""));
        out.put("at", p.getLong("at", 0));
        out.put("auto", p.getBoolean("auto", true));
        out.put("failed", p.getBoolean("failed", false));
        call.resolve(out);
    }

    @PluginMethod
    public void driveCreate(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, call.getString("name", "ledger.json"));
        intent.addFlags(READ_WRITE | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "driveCreated");
    }

    @ActivityCallback
    private void driveCreated(PluginCall call, ActivityResult result) {
        Uri uri = picked(call, result);
        if (uri == null) return;
        getBridge().execute(() -> {
            try {
                writeBackup(uri, call.getString("data", ""));
                link(uri, System.currentTimeMillis());
                call.resolve();
            } catch (IOException | RuntimeException e) {
                call.reject("backup failed", e);
            }
        });
    }

    @PluginMethod
    public void driveSave(PluginCall call) {
        String saved = drive().getString("uri", null);
        String data = call.getString("data", "");
        if (saved == null || data.isEmpty()) {
            call.reject("not linked");
            return;
        }
        try {
            writeBackup(Uri.parse(saved), data);
            drive().edit().putLong("at", System.currentTimeMillis()).putBoolean("failed", false).apply();
            call.resolve();
        } catch (IOException | RuntimeException e) {
            drive().edit().putBoolean("failed", true).apply();
            call.reject("backup failed", e);
        }
    }

    @PluginMethod
    public void driveOpen(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");
        intent.addFlags(READ_WRITE | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "driveOpened");
    }

    @ActivityCallback
    private void driveOpened(PluginCall call, ActivityResult result) {
        Uri uri = picked(call, result);
        if (uri == null) return;
        getBridge().execute(() -> {
            try {
                JSObject out = new JSObject();
                out.put("data", readBackup(uri));
                out.put("name", nameOf(uri));
                out.put("uri", uri.toString());
                call.resolve(out);
            } catch (IOException | RuntimeException e) {
                call.reject("read failed", e);
            }
        });
    }

    /** 가져오기를 마친 파일을 앞으로의 백업 파일로 쓴다. */
    @PluginMethod
    public void driveKeep(PluginCall call) {
        String uri = call.getString("uri", "");
        // 계속 쓸 권한을 주지 않는 파일이면 연결하지 않는다. 가져온 기록은 그대로 남는다
        if (uri.startsWith("content://")) {
            try {
                link(Uri.parse(uri), 0);
            } catch (RuntimeException e) {
                drive().edit().clear().apply();
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void driveAuto(PluginCall call) {
        drive().edit().putBoolean("auto", Boolean.TRUE.equals(call.getBoolean("on", true))).apply();
        call.resolve();
    }

    @PluginMethod
    public void driveUnlink(PluginCall call) {
        release();
        drive().edit().clear().apply();
        call.resolve();
    }

    private Uri picked(PluginCall call, ActivityResult result) {
        if (call == null) return null;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("cancelled", "CANCELLED");
            return null;
        }
        return data.getData();
    }

    private void link(Uri uri, long at) {
        String old = drive().getString("uri", null);
        getContext().getContentResolver().takePersistableUriPermission(uri, READ_WRITE);
        if (old != null && !old.equals(uri.toString())) release();
        drive().edit().putString("uri", uri.toString()).putString("name", nameOf(uri)).putLong("at", at).putBoolean("failed", false).apply();
    }

    private void release() {
        String old = drive().getString("uri", null);
        if (old == null) return;
        try {
            getContext().getContentResolver().releasePersistableUriPermission(Uri.parse(old), READ_WRITE);
        } catch (RuntimeException e) {
            // 이미 권한이 사라진 파일
        }
    }

    private String nameOf(Uri uri) {
        try (Cursor c = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (RuntimeException e) {
            // 이름을 알려주지 않는 저장소
        }
        return "백업 파일";
    }

    /** 쓴 뒤 다시 읽어 내용이 같은지 확인한다. */
    private void writeBackup(Uri uri, String text) throws IOException {
        if (text.isEmpty()) throw new IOException("empty backup");
        try (OutputStream s = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (s == null) throw new IOException("no stream");
            s.write(text.getBytes(StandardCharsets.UTF_8));
        }
        if (!text.equals(readBackup(uri))) throw new IOException("verify failed");
    }

    private String readBackup(Uri uri) throws IOException {
        try (InputStream s = getContext().getContentResolver().openInputStream(uri)) {
            if (s == null) throw new IOException("no stream");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = s.read(buf)) > 0) {
                if (out.size() + n > MAX_BACKUP) throw new IOException("too large");
                out.write(buf, 0, n);
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }
}
