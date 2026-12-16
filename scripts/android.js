const fs=require("fs"),path=require("path"),dir="android/app/src/main/",pkg=dir+"java/com/bonywings/admin/";
for(const f of fs.readdirSync("native"))fs.copyFileSync("native/"+f,pkg+f);

const perms=[
  "BLUETOOTH",
  "BLUETOOTH_ADMIN",
  "BLUETOOTH_CONNECT",
  "ACCESS_FINE_LOCATION",
  "FOREGROUND_SERVICE",
  "FOREGROUND_SERVICE_CONNECTED_DEVICE",
  "POST_NOTIFICATIONS"
].map(p=>`<uses-permission android:name="android.permission.${p}"${p==="ACCESS_FINE_LOCATION"?' android:maxSdkVersion="30"':""}/>`).join("\n")
+'\n<uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation"/>\n';

let m=fs.readFileSync(dir+"AndroidManifest.xml","utf8");
if(!m.includes("HubService")){
  m=m.replace("<application",perms+"<application")
     .replace("</application>",'<service android:name=".HubService" android:exported="false" android:foregroundServiceType="connectedDevice"/>\n</application>');
}

/* Reemplazar icono de la APK con assets/bw_icon.png en drawable y mipmaps */
fs.mkdirSync(dir+"res/drawable-nodpi",{recursive:true});
fs.copyFileSync("assets/bw_icon.png",dir+"res/drawable-nodpi/bw_icon.png");
const resDir=dir+"res/";
for(const entry of fs.readdirSync(resDir)){
  const full=path.join(resDir,entry);
  if(entry==="mipmap-anydpi-v26"){fs.rmSync(full,{recursive:true,force:true});continue;}
  if(entry.startsWith("mipmap-")){
    for(const file of fs.readdirSync(full)){
      if(file.startsWith("ic_launcher")&&/\.(png|webp)$/i.test(file))fs.copyFileSync("assets/bw_icon.png",path.join(full,file));
    }
  }
}
m=m.replace(/android:(icon|roundIcon)="[^"]*"/g,'android:$1="@drawable/bw_icon"');
fs.writeFileSync(dir+"AndroidManifest.xml",m);

/* Incrementar versionCode en CI para permitir actualizar APK sin desinstalar */
const buildGradlePath="android/app/build.gradle";
if(fs.existsSync(buildGradlePath)){
  let g=fs.readFileSync(buildGradlePath,"utf8");
  const runNum=Math.max(1,parseInt(process.env.GITHUB_RUN_NUMBER||"1",10)||1);
  g=g.replace(/versionCode\s+\d+/,`versionCode ${runNum}`)
     .replace(/versionName\s+"[^"]*"/,`versionName "1.0.${runNum}"`);
  fs.writeFileSync(buildGradlePath,g);
}
