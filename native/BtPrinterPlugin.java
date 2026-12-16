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
  private static final UUID SPP_UUID=UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
  private final ExecutorService cola=Executors.newSingleThreadExecutor();

  @PluginMethod public void start(PluginCall call){
    if(Build.VERSION.SDK_INT>=31) requestAllPermissions(call,"listo"); else listo(call);
  }

  @PermissionCallback private void listo(PluginCall call){
    if(Build.VERSION.SDK_INT>=31 && getPermissionState("bt")!=PermissionState.GRANTED){
      call.reject("Falta permiso Bluetooth");
      return;
    }
    Intent i=new Intent(getContext(),HubService.class);
    if(Build.VERSION.SDK_INT>=26) getContext().startForegroundService(i);
    else getContext().startService(i);
    call.resolve();
  }

  @PluginMethod public void print(PluginCall call){
    String mac=call.getString("mac"),data=call.getString("data");
    if(mac==null||data==null||mac.trim().isEmpty()){call.reject("Faltan datos de impresora");return;}
    String cleanMac=mac.trim().toUpperCase();
    if(!BluetoothAdapter.checkBluetoothAddress(cleanMac)){call.reject("MAC invalida: "+cleanMac);return;}
    byte[] bytes;
    try{bytes=Base64.decode(data,Base64.DEFAULT);}catch(Exception e){call.reject("Datos invalidos");return;}

    cola.execute(()->{
      BluetoothAdapter adapter=BluetoothAdapter.getDefaultAdapter();
      if(adapter==null||!adapter.isEnabled()){call.reject("Bluetooth apagado o no disponible");return;}
      try{adapter.cancelDiscovery();}catch(SecurityException ignored){}

      Exception lastErr=null;
      for(int intento=1;intento<=2;intento++){
        try(BluetoothSocket s=adapter.getRemoteDevice(cleanMac).createRfcommSocketToServiceRecord(SPP_UUID)){
          s.connect();
          OutputStream o=s.getOutputStream();
          o.write(bytes);
          o.flush();
          Thread.sleep(1300);
          lastErr=null;
          break;
        }catch(Exception e){
          lastErr=e;
          if(intento<2){try{Thread.sleep(600);}catch(InterruptedException ignored){}}
        }
      }
      /* Pausa breve tras cerrar el socket para que impresiones consecutivas a la misma MAC no colisionen */
      try{Thread.sleep(350);}catch(InterruptedException ignored){}
      if(lastErr==null) call.resolve();
      else call.reject(lastErr.getMessage()!=null?lastErr.getMessage():"Error de conexion Bluetooth");
    });
  }
}
