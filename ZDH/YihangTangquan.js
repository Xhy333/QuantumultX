
   [MITM]
   hostname = xapi.weimob.com,statistic.weimobdc.com
   [rewrite_local]
   ^https?:\/\/xapi\.weimob\.com\/api3\/ url script-request-header YihangTangquan.js
   ^https?:\/\/xapi\.weimob\.com\/api3\/ url script-response-body YihangTangquan.js
   ^https?:\/\/xapi\.weimob\.com\/fe\/mapi\/ url script-response-body YihangTangquan.js
   ^https?:\/\/statistic\.weimobdc\.com\/.*wm\.css url script-request-header YihangTangquan.js
   [task_local]
   0 8 * * * YihangTangquan.js, tag=易航汤泉水汇
