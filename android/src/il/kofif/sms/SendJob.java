package il.kofif.sms;

import android.app.job.JobParameters;
import android.app.job.JobService;

public class SendJob extends JobService {
  @Override public boolean onStartJob(JobParameters p) { new Thread(() -> jobFinished(p, Box.flush(this))).start(); return true; }
  @Override public boolean onStopJob(JobParameters p) { return true; }
}
