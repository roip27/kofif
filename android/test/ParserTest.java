package il.kofif.sms;
import java.nio.file.*;
public class ParserTest {
  public static void main(String[] a) throws Exception {
    int bad = 0, n = 0; for (String l : Files.readAllLines(Paths.get(a[0]))) { int i = l.indexOf('\t'); String t = l.substring(0, i), want = l.substring(i + 1); Parser.Charge c = Parser.parse(t, "2027-01-05"); String num = c == null ? "" : c.amount == Math.rint(c.amount) ? String.valueOf((long) c.amount) : String.valueOf(c.amount);
      String got = c == null ? "-" : num + "|" + c.shop + "|" + c.date + "|" + c.refund + "|" + c.sig + "|" + c.auto; n++; if (!got.equals(want)) { bad++; System.out.println("BAD want " + want + " got " + got); } }
    System.out.println(n + " checked, " + bad + " bad"); if (bad > 0) System.exit(1);
  }
}
