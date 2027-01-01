package il.kofif.sms;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/** התיבה של המשפחה, ותור של חיובים שעוד לא נשלחו. נשמרים ונשלחים רק סכום, עסק ותאריך. */
final class Box {
  static final String BASE = "https://firestore.googleapis.com/v1/projects/kofif-76a1d/databases/(default)/documents/";
  static final String KEY = "AIzaSyCsnn1Zfh5nleX0kfmzy0VL0T9Y-_jdkjA";
  static final Object LOCK = new Object();
  static SharedPreferences p(Context c) { return c.getSharedPreferences("box", 0); }
  static boolean linked(Context c) { return p(c).contains("key"); }

  static void add(Context c, Parser.Charge x, long at) {
    try { synchronized (LOCK) {
      JSONArray q = new JSONArray(p(c).getString("q", "[]"));
      q.put(new JSONObject().put("id", x.sig + "-" + Long.toString(at, 36)).put("amount", x.amount).put("shop", x.shop).put("date", x.date).put("sig", x.sig));
      p(c).edit().putString("q", q.toString()).commit();
    } } catch (Exception e) { throw new RuntimeException(e); }
    send(c);
  }
  static void send(Context c) {
    c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(1, new ComponentName(c, SendJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setBackoffCriteria(30000, JobInfo.BACKOFF_POLICY_EXPONENTIAL).setPersisted(true).build());
  }
  /** מחזיר true אם צריך לנסות שוב אחר כך */
  static boolean flush(Context c) {
    try { while (true) {
      String fam, key; JSONObject x; synchronized (LOCK) { fam = p(c).getString("fam", null); key = p(c).getString("key", null); JSONArray q = new JSONArray(p(c).getString("q", "[]")); if (key == null || q.length() == 0) return false; x = q.getJSONObject(0); }
      JSONObject f = new JSONObject().put("amount", new JSONObject().put("doubleValue", x.getDouble("amount"))); for (String k : new String[] { "shop", "date", "sig" }) f.put(k, new JSONObject().put("stringValue", x.getString(k)));
      HttpURLConnection h = (HttpURLConnection) new URL(BASE + "families/" + fam + "/drops/" + key + "/in?documentId=" + x.getString("id") + "&key=" + KEY).openConnection(); int code;
      try { h.setConnectTimeout(15000); h.setReadTimeout(15000); h.setRequestMethod("POST"); h.setRequestProperty("Content-Type", "application/json"); h.setDoOutput(true); try (OutputStream o = h.getOutputStream()) { o.write(new JSONObject().put("fields", f).toString().getBytes("UTF-8")); } code = h.getResponseCode(); } finally { h.disconnect(); }
      if (code == 403) { p(c).edit().putString("err", "off").apply(); return false; } // החיבור בוטל מתוך קופיף
      if (code != 200 && code != 409 && code != 400) return true;
      synchronized (LOCK) { JSONArray q = new JSONArray(p(c).getString("q", "[]")); if (q.length() > 0 && q.getJSONObject(0).getString("id").equals(x.getString("id"))) q.remove(0);
        SharedPreferences.Editor e = p(c).edit().putString("q", q.toString()).remove("err"); if (code != 400) e.putInt("n", p(c).getInt("n", 0) + 1).putString("last", x.getString("shop") + ", " + x.getDouble("amount") + " ₪"); e.commit(); }
    } } catch (Exception e) { return true; }
  }
}
