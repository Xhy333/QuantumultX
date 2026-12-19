
   [MITM]
   hostname = xapi.weimob.com
   [rewrite_local]
   ^https?:\/\/xapi\.weimob\.com\/api3\/ url script-request-header YihangTangquan.js
   ^https?:\/\/xapi\.weimob\.com\/fe\/mapi\/user\/loginX url script-response-body YihangTangquan.js

[task_local]
0 7 * * * YihangTangquan.js
