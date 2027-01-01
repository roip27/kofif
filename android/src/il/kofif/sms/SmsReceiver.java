package il.kofif.sms;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import java.time.LocalDate;

/** ההודעה נקראת כאן ונזרקת. רק חיוב ודאי ממשיך הלאה. */
public class SmsReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(i.getAction()) || !Box.linked(c)) return;
    SmsMessage[] ms = Telephony.Sms.Intents.getMessagesFromIntent(i); if (ms == null || ms.length == 0 || ms[0] == null) return;
    StringBuilder b = new StringBuilder(); for (SmsMessage m : ms) if (m != null && m.getMessageBody() != null) b.append(m.getMessageBody());
    Parser.Charge x = Parser.parse(b.toString(), LocalDate.now().toString()); if (x != null && x.auto) Box.add(c, x, ms[0].getTimestampMillis());
  }
}
