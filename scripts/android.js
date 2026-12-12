const fs=require("fs"),dir="android/app/src/main/",pkg=dir+"java/com/bonywings/admin/";
for(const f of fs.readdirSync("native"))fs.copyFileSync("native/"+f,pkg+f);
const perms=["BLUETOOTH","BLUETOOTH_ADMIN","BLUETOOTH_CONNECT","ACCESS_FINE_LOCATION","FOREGROUND_SERVICE","FOREGROUND_SERVICE_CONNECTED_DEVICE","POST_NOTIFICATIONS"].map(p=>`<uses-permission android:name="android.permission.${p}"${p==="ACCESS_FINE_LOCATION"?' android:maxSdkVersion="30"':""}/>`).join("\n")+'\n<uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation"/>\n';
let m=fs.readFileSync(dir+"AndroidManifest.xml","utf8");
if(!m.includes("HubService"))m=m.replace("<application",perms+"<application").replace("</application>",'<service android:name=".HubService" android:exported="false" android:foregroundServiceType="connectedDevice"/>\n</application>');
fs.mkdirSync(dir+"res/drawable-nodpi",{recursive:true});
fs.copyFileSync("assets/bw_icon.png",dir+"res/drawable-nodpi/bw_icon.png");
m=m.replace(/android:(icon|roundIcon)="[^"]*"/g,'android:$1="@drawable/bw_icon"');
fs.writeFileSync(dir+"AndroidManifest.xml",m);
