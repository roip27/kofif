package il.kofif.sms;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** אותו זיהוי כמו parseSms ו-isCharge ב-js/parse.js. tests/sms.tsv בודק ששניהם מסכימים. רץ בטלפון: נוסח ההודעה לא נשלח. */
final class Parser {
  static final class Charge { double amount; String shop, date, sig; boolean refund, auto; }
  static final String MONEY = "(?:₪|ש[\"״'׳]{0,2}ח|שקלים|שקל|nis|ils)";
  static final String N = "([0-9]{1,3}(?:,[0-9]{3})+(?:\\.[0-9]{1,2})?|[0-9]+(?:\\.[0-9]{1,2})?)";
  // ב-JS הסימן \b מכיר רק אותיות לטיניות וספרות
  static final String B = "(?:(?<=[A-Za-z0-9_])(?![A-Za-z0-9_])|(?<![A-Za-z0-9_])(?=[A-Za-z0-9_]))";
  static Pattern re(String s) { return Pattern.compile(s, Pattern.CASE_INSENSITIVE); }

  static String norm(String s) {
    return (s == null ? "" : s).replaceAll("[\u200e\u200f\u202a-\u202e\u2066-\u2069]", "").replaceAll("[־–—]", "-").replaceAll("[\\s\u00a0\ufeff\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+", " ").trim();
  }
  static double amount(String t) {
    t = t.replaceAll(B + "[0-9]{1,2}[./][0-9]{1,2}[./][0-9]{2,4}" + B, " ").replaceAll(B + "[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?" + B, " ");
    for (String p : new String[] { N + "\\s*" + MONEY, MONEY + "\\s*" + N, "(?:בסך|סכום|ע\"ס)\\s*:?\\s*" + N }) { Matcher m = re(p).matcher(t); if (m.find()) return Double.parseDouble(m.group(1).replace(",", "")); }
    return 0;
  }
  static boolean isCharge(String t) {
    return re(MONEY).matcher(t).find() && re("עסק|רכיש|קני|חויב|חיוב|שילמת|שולם|בכרטיס|purchase|transaction|charged|paid").matcher(t).find()
      && !re("נדח|סורב|לא אושר|לא בוצע|בוטל|חיוב ה?חודשי|חיוב ה?קרוב|חיוב ה?הבא|יחויב|סך ה?חיובים|סה[\"״׳']?כ|יתרה|יתרת|הופקד|משכורת|הלוואה|מסגרת|מבצע|הטבה|הנחה|declined|refused|balance|cancel").matcher(t).find();
  }
  static String hash(String s) { int h = 5381; for (int i = 0; i < s.length(); ) { int c = s.codePointAt(i); h = (h * 33) ^ c; i += Character.charCount(c); } return Long.toString(h & 0xffffffffL, 36); }

  static Charge parse(String raw, String today) {
    String t = norm(raw); if (t.isEmpty() || re("קוד ה?(?:אימות|חד|כניסה|זיהוי|אישור|סודי)|(?:הקוד|קוד) (?:שלך|הוא)|סיסמ|verification code|otp").matcher(t).find()) return null;
    Charge c = new Charge(); c.amount = amount(t); if (c.amount <= 0) return null;
    c.refund = Pattern.compile("זיכוי|זוכה|החזר כספי").matcher(t).find(); String shop = "";
    Pattern[] ps = { Pattern.compile("(?:בבית (?:ה)?עסק|בית (?:ה)?עסק|אצל|לטובת)\\s*:?\\s*([^,.;\\n]{2,40})"), re(MONEY + "\\s*(?:,)?\\s*ב-?\\s*[\"״]?([^0-9,.;\"״][^,.;\"״]{1,40})"), Pattern.compile(B + "ב-\\s?([^0-9\\s,.;][^,.;]{1,40})"), re(B + "at\\s+([^,.;]{2,40})") };
    for (Pattern p : ps) { Matcher m = p.matcher(t); if (m.find()) { shop = m.group(1); break; } }
    shop = shop.replaceAll("\\s+(?:בתאריך|ביום|בשעה|בסך|בכרטיס|בוצע|אושר|על סך|ע\"ס|לפרטים|http|on [0-9]|ב-?[0-9]).*$", "").replaceAll("\\s*[-:]\\s*$", "").trim().replaceAll("^[\"״'](.*?)[\"״']?$", "$1");
    c.shop = shop.isEmpty() ? "חיוב" : shop; c.date = today; c.sig = hash(t); c.auto = !c.refund && isCharge(t);
    Matcher d = Pattern.compile(B + "([0-9]{1,2})[./]([0-9]{1,2})(?:[./]([0-9]{2,4}))?" + B + "(?!\\s*(?:₪|ש))").matcher(t);
    while (d.find()) { int dd = Integer.parseInt(d.group(1)), mm = Integer.parseInt(d.group(2)); if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
      String ys = d.group(3); int y = ys == null ? Integer.parseInt(today.substring(0, 4)) : Integer.parseInt(ys) + (ys.length() == 2 ? 2000 : 0); String s = iso(y, mm, dd); if (ys == null && s.compareTo(today) > 0) s = iso(y - 1, mm, dd); if (s.compareTo(today) <= 0) c.date = s; break; } }
    return c;
  }
  static String iso(int y, int m, int d) { return y + "-" + (m < 10 ? "0" : "") + m + "-" + (d < 10 ? "0" : "") + d; }
}
