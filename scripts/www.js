const fs=require("fs");
fs.rmSync("www",{recursive:true,force:true});fs.mkdirSync("www");
for(const d of ["css","js","img"])fs.cpSync(d,"www/"+d,{recursive:true});
fs.copyFileSync("admin.html","www/index.html");
