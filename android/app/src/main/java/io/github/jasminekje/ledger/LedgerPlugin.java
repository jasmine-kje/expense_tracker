package io.github.jasminekje.ledger;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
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
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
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

    private JSObject status() {
        JSObject out = new JSObject();
        out.put("sms", getPermissionState("sms") == PermissionState.GRANTED);
        out.put("noti", NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName()));
        return out;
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
}
