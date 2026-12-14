package com.xupertv.pro;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "XuperUpdater")
public class XuperUpdaterPlugin extends Plugin {
    private static final String RELEASE_API =
        "https://api.github.com/repos/reynal240212/xuper-tv-pro/releases/latest";
    private static final String DOWNLOAD_PREFIX =
        "https://github.com/reynal240212/xuper-tv-pro/releases/download/";
    private static final String PREFS = "xuper_app_updater";
    private static final String DOWNLOAD_ID_KEY = "download_id";

    @PluginMethod
    public void setPlayerOrientation(PluginCall call) {
        String orientation = call.getString("orientation", "default");
        getActivity().runOnUiThread(() -> {
            int requested = "landscape".equalsIgnoreCase(orientation)
                ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
            getActivity().setRequestedOrientation(requested);
            call.resolve();
        });
    }

    @PluginMethod
    public void checkForUpdate(PluginCall call) {
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) new URL(RELEASE_API).openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(12000);
                connection.setReadTimeout(12000);
                connection.setRequestProperty("Accept", "application/vnd.github+json");
                connection.setRequestProperty("User-Agent", "Xuper-TV-Pro-Updater");
                connection.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
                int status = connection.getResponseCode();
                if (status < 200 || status >= 300) {
                    throw new IllegalStateException("GitHub respondió HTTP " + status);
                }

                StringBuilder body = new StringBuilder();
                try (InputStream stream = connection.getInputStream();
                     BufferedReader reader = new BufferedReader(new InputStreamReader(stream, "UTF-8"))) {
                    String line;
                    while ((line = reader.readLine()) != null) body.append(line);
                }

                JSONObject release = new JSONObject(body.toString());
                String latestVersion = normalizeVersion(release.optString("tag_name", ""));
                String currentVersion = installedVersion();
                String downloadUrl = findApkUrl(release.optJSONArray("assets"));
                if (latestVersion.isEmpty() || downloadUrl.isEmpty()) {
                    throw new IllegalStateException("La publicación no contiene una APK válida.");
                }

                JSObject result = new JSObject();
                result.put("currentVersion", currentVersion);
                result.put("latestVersion", latestVersion);
                result.put("updateAvailable", compareVersions(latestVersion, currentVersion) > 0);
                result.put("downloadUrl", downloadUrl);
                result.put("releaseUrl", release.optString("html_url", ""));
                call.resolve(result);
            } catch (Exception error) {
                call.reject("No se pudo consultar la actualización: " + error.getMessage());
            } finally {
                if (connection != null) connection.disconnect();
            }
        }, "xuper-update-check").start();
    }

    @PluginMethod
    public void downloadUpdate(PluginCall call) {
        String downloadUrl = call.getString("url", "");
        if (!isTrustedReleaseUrl(downloadUrl)) {
            call.reject("La dirección de actualización no es válida.");
            return;
        }
        if (!hasInstallPermission()) {
            openInstallPermissionSettings();
            JSObject result = new JSObject();
            result.put("permissionRequired", true);
            call.resolve(result);
            return;
        }

        try {
            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) throw new IllegalStateException("El gestor de descargas de Android no está disponible.");

            long previousId = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getLong(DOWNLOAD_ID_KEY, -1L);
            if (previousId >= 0) manager.remove(previousId);

            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(downloadUrl));
            request.setTitle("Actualización de Xuper TV Pro");
            request.setDescription("Descargando la nueva versión");
            request.setMimeType("application/vnd.android.package-archive");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(false);
            request.setDestinationInExternalFilesDir(
                getContext(), Environment.DIRECTORY_DOWNLOADS, "xuper-tv-pro-update.apk");

            long downloadId = manager.enqueue(request);
            getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putLong(DOWNLOAD_ID_KEY, downloadId).apply();

            JSObject result = new JSObject();
            result.put("permissionRequired", false);
            result.put("downloadId", downloadId);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("No se pudo iniciar la descarga: " + error.getMessage());
        }
    }

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {
        long downloadId = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getLong(DOWNLOAD_ID_KEY, -1L);
        JSObject result = new JSObject();
        if (downloadId < 0) {
            result.put("state", "idle");
            result.put("percent", 0);
            call.resolve(result);
            return;
        }

        DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (manager == null) {
            call.reject("El gestor de descargas de Android no está disponible.");
            return;
        }

        Cursor cursor = null;
        try {
            cursor = manager.query(new DownloadManager.Query().setFilterById(downloadId));
            if (cursor == null || !cursor.moveToFirst()) {
                result.put("state", "failed");
                result.put("percent", 0);
            } else {
                int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long downloaded = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                long total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                int percent = total > 0 ? (int) Math.min(100, downloaded * 100 / total) : 0;
                String state = "pending";
                if (status == DownloadManager.STATUS_RUNNING) state = "downloading";
                else if (status == DownloadManager.STATUS_SUCCESSFUL) state = "downloaded";
                else if (status == DownloadManager.STATUS_FAILED) state = "failed";
                result.put("state", state);
                result.put("percent", percent);
            }
            call.resolve(result);
        } catch (Exception error) {
            call.reject("No se pudo consultar la descarga: " + error.getMessage());
        } finally {
            if (cursor != null) cursor.close();
        }
    }

    @PluginMethod
    public void installDownloadedUpdate(PluginCall call) {
        if (!hasInstallPermission()) {
            openInstallPermissionSettings();
            JSObject result = new JSObject();
            result.put("permissionRequired", true);
            call.resolve(result);
            return;
        }

        long downloadId = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getLong(DOWNLOAD_ID_KEY, -1L);
        DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        if (downloadId < 0 || manager == null) {
            call.reject("Primero descarga la actualización.");
            return;
        }

        Cursor cursor = null;
        try {
            cursor = manager.query(new DownloadManager.Query().setFilterById(downloadId));
            if (cursor == null || !cursor.moveToFirst() ||
                cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)) != DownloadManager.STATUS_SUCCESSFUL) {
                call.reject("La descarga aún no ha terminado.");
                return;
            }
            Uri apkUri = manager.getUriForDownloadedFile(downloadId);
            if (apkUri == null) throw new IllegalStateException("No se encontró el archivo descargado.");

            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(installIntent);

            JSObject result = new JSObject();
            result.put("permissionRequired", false);
            result.put("started", true);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Android no pudo abrir el instalador: " + error.getMessage());
        } finally {
            if (cursor != null) cursor.close();
        }
    }

    private boolean hasInstallPermission() {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
            getContext().getPackageManager().canRequestPackageInstalls();
    }

    private void openInstallPermissionSettings() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        Intent settingsIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:" + getContext().getPackageName()));
        getActivity().startActivity(settingsIntent);
    }

    private String installedVersion() throws Exception {
        PackageInfo info;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            info = getContext().getPackageManager().getPackageInfo(
                getContext().getPackageName(), android.content.pm.PackageManager.PackageInfoFlags.of(0));
        } else {
            //noinspection deprecation
            info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
        }
        return info.versionName == null ? "0" : info.versionName;
    }

    private String findApkUrl(JSONArray assets) throws Exception {
        if (assets == null) return "";
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.getJSONObject(i);
            if ("app-release.apk".equals(asset.optString("name"))) {
                String url = asset.optString("browser_download_url", "");
                return isTrustedReleaseUrl(url) ? url : "";
            }
        }
        return "";
    }

    private boolean isTrustedReleaseUrl(String value) {
        if (value == null || !value.startsWith(DOWNLOAD_PREFIX)) return false;
        Uri uri = Uri.parse(value);
        return "https".equalsIgnoreCase(uri.getScheme()) &&
            "github.com".equalsIgnoreCase(uri.getHost()) &&
            uri.getPath() != null && uri.getPath().endsWith("/app-release.apk");
    }

    private String normalizeVersion(String value) {
        return value == null ? "" : value.trim().replaceFirst("^[vV]", "");
    }

    private int compareVersions(String left, String right) {
        String[] a = normalizeVersion(left).split("[.+-]");
        String[] b = normalizeVersion(right).split("[.+-]");
        int count = Math.max(a.length, b.length);
        for (int i = 0; i < count; i++) {
            long av = i < a.length ? numberOrZero(a[i]) : 0;
            long bv = i < b.length ? numberOrZero(b[i]) : 0;
            if (av != bv) return av > bv ? 1 : -1;
        }
        return 0;
    }

    private long numberOrZero(String value) {
        try { return Long.parseLong(value); }
        catch (NumberFormatException ignored) { return 0; }
    }
}
