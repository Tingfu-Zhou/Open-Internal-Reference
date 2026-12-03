package tech.openreference.app;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.net.ssl.HttpsURLConnection;

/** Transport for the bundled reader page. The caller supplies the credential for each request. */
final class ResearchHttp implements AutoCloseable {
    interface Reply { void send(int id, String payload, String error); }

    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private HttpsURLConnection active;
    private boolean closed;

    synchronized void post(int id, String endpoint, String key, String body, Reply reply) {
        if (closed) return;
        worker.execute(() -> {
            HttpsURLConnection connection = null;
            try {
                URI uri = URI.create(endpoint);
                if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null
                        || uri.getQuery() != null || uri.getFragment() != null)
                    throw new IOException("无效的 HTTPS 接口地址。");
                connection = (HttpsURLConnection) uri.toURL().openConnection();
                synchronized (this) {
                    if (closed) return;
                    active = connection;
                }
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(15000);
                boolean chat = uri.getPath().endsWith("/chat/completions");
                connection.setReadTimeout(chat ? 600_000 : 90_000);
                connection.setUseCaches(false);
                connection.setRequestMethod("POST");
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                connection.setRequestProperty("Authorization", "Bearer " + key);
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                connection.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream output = connection.getOutputStream()) { output.write(bytes); }
                int status = connection.getResponseCode();
                if (status < 200 || status >= 300) {
                    reply.send(id, null, statusMessage(status));
                    return;
                }
                try (InputStream input = connection.getInputStream()) {
                    String data = read(input);
                    if (uri.getPath().equals("/v1/tools/search")) data = compactResults(data);
                    if (chat) data = compactCompletion(data);
                    reply.send(id, data, null);
                }
            } catch (SocketTimeoutException e) {
                reply.send(id, null, "连接超时，请稍后重试。");
            } catch (JSONException e) {
                reply.send(id, null, "接口返回的数据格式异常。");
            } catch (IOException | IllegalArgumentException e) {
                reply.send(id, null, "请求未完成，请检查网络和 API 地址后重试。");
            } finally {
                synchronized (this) { active = null; }
                if (connection != null) connection.disconnect();
            }
        });
    }

    private static String statusMessage(int status) {
        switch (status) {
            case 401: case 403: return "API Key 无效或没有调用权限。";
            case 402: return "账户余额不足。";
            case 429: return "请求过于频繁，请稍后重试。";
            case 400: case 404: return "请检查 API 地址、模型 ID 及接口支持情况（HTTP " + status + "）。";
            default: return "服务返回 HTTP " + status + "，请稍后重试。";
        }
    }

    private static String read(InputStream input) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int count;
        while ((count = input.read(buffer)) != -1) {
            if (out.size() + count > 12 * 1024 * 1024) throw new IOException("Response too large");
            out.write(buffer, 0, count);
        }
        return out.toString("UTF-8");
    }

    // Send only the final answer and completion status across the WebView bridge.
    private static String compactCompletion(String json) throws JSONException {
        JSONArray choices = new JSONObject(json).getJSONArray("choices");
        JSONObject choice = choices.optJSONObject(0);
        if (choice != null) {
            JSONObject message = choice.optJSONObject("message");
            if (message != null) message.remove("reasoning_content");
        }
        return new JSONObject().put("choices", choices).toString();
    }

    private static String compactResults(String json) throws JSONException {
        JSONArray rows = new JSONObject(json).getJSONArray("results");
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row != null) {
                String content = row.optString("content", "");
                if (content.length() > 8000) row.put("content", content.substring(0, 8000));
            }
        }
        return new JSONObject().put("results", rows).toString();
    }

    @Override public synchronized void close() {
        closed = true;
        worker.shutdownNow();
        if (active != null) active.disconnect();
    }
}
