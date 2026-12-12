package com.bonywings.admin;
import android.Manifest;
import android.bluetooth.*;
import android.content.Intent;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.OutputStream;
import java.util.UUID;
import java.util.concurrent.*;

@CapacitorPlugin(name="BtPrinter",permissions={
  @Permission(alias="bt",strings={Manifest.permission.BLUETOOTH_CONNECT}),
  @Permission(alias="aviso",strings={Manifest.permission.POST_NOTIFICATIONS})})
public class BtPrinterPlugin extends Plugin {
  private final ExecutorService cola=Executors.newSingleThreadExecutor();

  @PluginMethod public void start(PluginCall call){
    if(Build.VERSION.SDK_INT>=31) requestAllPermissions(call,"listo"); else listo(call);
  }
  @PermissionCallback private void listo(PluginCall call){
    if(Build.VERSION.SDK_INT>=31 && getPermissionState("bt")!=PermissionState.GRANTED){call.reject("Falta permiso Bluetooth");return;}
    Intent i=new Intent(getContext(),HubService.class);
    if(Build.VERSION.SDK_INT>=26) getContext().startForegroundService(i); else getContext().startService(i);
    call.resolve();
  }
  @PluginMethod public void print(PluginCall call){
    String mac=call.getString("mac"),data=call.getString("data");
    if(mac==null||data==null){call.reject("Faltan datos");return;}
    cola.execute(()->{
      try(BluetoothSocket s=BluetoothAdapter.getDefaultAdapter().getRemoteDevice(mac.toUpperCase())
          .createRfcommSocketToServiceRecord(UUID.fromString("00001101-0000-1000-8000-00805F9B34FB"))){
        s.connect();
        OutputStream o=s.getOutputStream();
        o.write(Base64.decode(data,Base64.DEFAULT));
        o.flush();
        Thread.sleep(1200);
        call.resolve();
      }catch(Exception e){call.reject(e.getMessage());}
    });
  }
}
