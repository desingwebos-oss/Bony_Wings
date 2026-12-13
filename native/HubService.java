package com.bonywings.admin;
import android.app.*;
import android.content.Intent;
import android.os.*;
public class HubService extends Service {
  @Override public int onStartCommand(Intent i,int f,int id){
    Notification.Builder b;
    if(Build.VERSION.SDK_INT>=26){
      getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("hub","HUB",NotificationManager.IMPORTANCE_LOW));
      b=new Notification.Builder(this,"hub");
    } else b=new Notification.Builder(this);
    startForeground(1,b.setContentTitle("Bony Wings HUB activo - Escuchando pedidos").setSmallIcon(android.R.drawable.stat_sys_data_bluetooth).setOngoing(true).build());
    return START_NOT_STICKY;
  }
  @Override public IBinder onBind(Intent i){return null;}
}
