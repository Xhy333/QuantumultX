/*
------------------------------------------
@Author: Xhy333
@Description: 汤小嘟养成记 多账号状态监测 + 自动互动 / 收猪 / 开盲盒
@Date: 2026.12.13
------------------------------------------
📌 QuantumultX 配置：
   [MITM]
   hostname = *.app.weimobcloud.com, capi.weimobcloud.com

   [rewrite_local]
   ^https:\/\/[\w\-]+\.app\.weimobcloud\.com\/h5\/ url script-request-header Tangdaren.js
   ^https:\/\/capi\.weimobcloud\.com\/h5\/ url script-request-header Tangdaren.js

   [task_local]
   0 7 * * * Tangdaren.js

   远程重写抓包：https://raw.githubusercontent.com/Xhy333/QuantumultX/refs/heads/main/ZDH/Tangdaren.js

    BoxJs配置：https://raw.githubusercontent.com/Xhy333/QuantumultX/main/Boxjs/Xhy333.json

📌 两种模式：
   MITM 触发 → 自动抓取 wid + token，保存到 QH_TDR
   定时触发 → 读取各账号状态，自动互动 / 满级收猪 / 开盲盒，并推送通知

📌 QH_TDR 格式：wid（微盟 WID，纯数字，多个用 & 分隔）
   自动抓取时写入：wid
   手动设置时：wid 即可（wid 能换 token，不需要 openId）
   也可以手填 wid#token 强制走缓存 token（登录接口挂了时用）
   例：QH_TDR = 1234567890&9876543210#eyJhbGciOi...

📌 多账号：QH_TDR 用 & 分隔，CFG.concurrency 控制并发（默认 3，1=串行）
📌 兑换：默认只读，报告里列「币够的商品 [id]名称 价格」；要自动下单就改文件顶部 EXCHANGE
   （auto=true + productId + 收货/实名信息；productType=3 票券类强制要实名+地址）
   省市区只填名字就行（"上海"可匹配"上海市"），脚本用 /h5/area-divisions 自动换 code


====================================
⚠️【免责声明】
------------------------------------------
1、此脚本仅用于学习研究，不保证其合法性、准确性、有效性，请根据情况自行判断，本人对此不承担任何保证责任。
2、由于此脚本仅用于学习研究，您必须在下载后 24 小时内将所有内容从您的计算机或手机或任何存储设备中完全删除，若违反规定引起任何事件本人对此均不负责。
3、请勿将此脚本用于任何商业或非法目的，若违反规定请自行对此负责。
4、此脚本涉及应用与本人无关，本人对因此引起的任何隐私泄漏或其他后果不承担任何责任。
5、本人对任何脚本引发的问题概不负责，包括但不限于由脚本错误引起的任何损失和损害。
6、如果任何单位或个人认为此脚本可能涉嫌侵犯其权利，应及时通知并提供身份证明，所有权证明，我们将在收到认证文件确认后删除此脚本。
7、所有直接或间接使用、查看此脚本的人均应该仔细阅读此声明。本人保留随时更改或补充此声明的权利。一旦您使用或复制了此脚本，即视为您已接受此免责声明。
*******************************************/
