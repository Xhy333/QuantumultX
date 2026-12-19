[MITM]
   hostname = xapi.weimob.com, capi.weimobcloud.com, image-c.weimobwmc.com, xapi.weimobqa.com

[rewrite_local]
   ^https?:\/\/xapi\.weimob\.com\/api3\/onecrm\/mactivity\/sign\/ url script-request-header YihangTangquan.js
   ^https?:\/\/xapi\.weimob\.com\/api3\/onecrm\/mactivity\/sign\/ url script-response-body YihangTangquan.js

[task_local]
0 7 * * * YihangTangquan.js
