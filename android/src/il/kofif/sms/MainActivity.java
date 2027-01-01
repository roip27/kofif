package il.kofif.sms;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

public class MainActivity extends Activity {
  static final String SITE = "https://roip27.github.io/kofif/#smsauto";
  LinearLayout box; boolean asked;

  @Override protected void onCreate(Bundle s) {
    super.onCreate(s); box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setGravity(Gravity.CENTER); box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL); int p = dp(28); box.setPadding(p, p, p, p); box.setFitsSystemWindows(true); setContentView(box);
    if (s == null) link(getIntent());
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); link(i); }
  @Override protected void onResume() { super.onResume(); draw(); if (Box.linked(this)) Box.send(this); }
  @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { draw(); }

  boolean allowed() { return checkSelfPermission(Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED; }
  void request() { asked = true; requestPermissions(new String[] { Manifest.permission.RECEIVE_SMS }, 1); }
  int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

  /** כל אתר יכול לפתוח קישור כזה, ולכן לא מתחברים בלי אישור ובלי להשוות את הקוד */
  void link(Intent i) {
    Uri u = i == null ? null : i.getData(); if (u == null || !"kofif".equals(u.getScheme())) return; String k = u.getQueryParameter("k"); i.setData(null);
    if (k == null || !k.matches("[A-Za-z0-9_-]{8,80}\\.[a-f0-9]{40}")) return; String[] x = k.split("\\.");
    if (x[1].equals(Box.p(this).getString("key", null))) { if (!allowed()) request(); return; }
    new AlertDialog.Builder(this).setTitle("לחבר לקופיף?").setMessage("הקוד במסך של קופיף צריך להיות " + x[1].substring(36) + ".\n\nמעכשיו חיובים שמגיעים ב־SMS יירשמו לבד בתקציב של המשפחה שלכם.")
      .setPositiveButton("חיבור", (d, w) -> { Box.p(this).edit().clear().putString("fam", x[0]).putString("key", x[1]).commit(); draw(); if (!allowed()) request(); }).setNegativeButton("ביטול", null).show();
  }
  void text(String s, int size, boolean bold) { TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(Color.rgb(23, 64, 61)); t.setGravity(Gravity.CENTER); t.setPadding(0, dp(6), 0, dp(6)); if (bold) t.setTypeface(t.getTypeface(), 1); box.addView(t, -1, -2); }
  void button(String s, boolean main, Runnable r) {
    Button b = new Button(this); b.setText(s); b.setTextSize(18); b.setAllCaps(false); b.setTextColor(main ? Color.WHITE : Color.rgb(15, 118, 110)); GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(26)); g.setColor(main ? Color.rgb(15, 118, 110) : Color.TRANSPARENT); b.setBackground(g); b.setStateListAnimator(null);
    LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(-1, dp(52)); l.topMargin = dp(12); box.addView(b, l); b.setOnClickListener(v -> r.run());
  }
  void open(Intent i) { try { startActivity(i); } catch (Exception e) { /* אין מי שיפתח */ } }

  void draw() {
    box.removeAllViews(); ImageView m = new ImageView(this); m.setImageResource(R.drawable.icon); box.addView(m, dp(112), dp(112)); SharedPreferences p = Box.p(this);
    if (!Box.linked(this)) { text("עוד צעד אחד", 26, true); text("חוזרים לקופיף ולוחצים על ״חיבור״.", 18, false); button("לפתוח את קופיף", true, () -> open(new Intent(Intent.ACTION_VIEW, Uri.parse(SITE)))); return; }
    if (!allowed()) {
      text("חסר אישור", 26, true); text("קופיף צריך לקרוא הודעות SMS כדי לזהות חיובים. נוסח ההודעות לא יוצא מהטלפון.", 18, false); button("לאשר", true, this::request);
      if (asked || p.getBoolean("no", false)) { p.edit().putBoolean("no", true).apply(); text("לא נפתח חלון אישור? בהגדרות האפליקציה לוחצים על שלוש הנקודות למעלה, ״מתן הרשאה להגדרות מוגבלות״, ואז הרשאות, SMS.", 16, false); button("להגדרות האפליקציה", false, () -> open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())))); }
      return;
    }
    if ("off".equals(p.getString("err", null))) { text("החיבור בוטל", 26, true); text("כדי להתחבר שוב, לוחצים על ״חיבור״ בקופיף.", 18, false); button("לפתוח את קופיף", true, () -> open(new Intent(Intent.ACTION_VIEW, Uri.parse(SITE)))); return; }
    text("הכול מחובר", 26, true); text("חיובים שיגיעו ב־SMS יירשמו לבד. אפשר לסגור ולשכוח מזה.", 18, false); int n = p.getInt("n", 0); if (n > 0) text((n == 1 ? "חיוב אחד נשלח" : n + " חיובים נשלחו") + ". האחרון: " + p.getString("last", ""), 16, false);
    button("ניתוק", false, () -> new AlertDialog.Builder(this).setTitle("לנתק?").setMessage("חיובים חדשים לא יירשמו לבד.").setPositiveButton("ניתוק", (d, w) -> { p.edit().clear().commit(); draw(); }).setNegativeButton("ביטול", null).show());
  }
}
