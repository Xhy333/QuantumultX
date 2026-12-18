/*
------------------------------------------
@Author: Xhy333
@Description: 汤小嘟养成记 多账号状态监测 + 自动互动 / 收猪 / 开盲盒 /分享
@Date: 2026.12.13
------------------------------------------
📌 QuantumultX 配置：
    [MITM]
    hostname = *.weimobcloud.com, *.weimob.com, *.weimobwmc.com, weimobcloud.com, weimob.com

    #本地
    [rewrite_local]
    ^https?:\/\/.*\/h5\/ url script-request-header Tangdaren.js
    ^https?:\/\/.*\/h5\/ url script-response-body Tangdaren.js

    [task_local]
    0 7 * * * Tangdaren.js

    #远程
    [rewrite_local]
    ^https?:\/\/.*\/h5\/ url script-request-header https://raw.githubusercontent.com/Xhy333/QuantumultX/refs/heads/main/ZDH/Tangdaren.js
    ^https?:\/\/.*\/h5\/ url script-response-body https://raw.githubusercontent.com/Xhy333/QuantumultX/refs/heads/main/ZDH/Tangdaren.js

    [task_local]
    0 7 * * * https://raw.githubusercontent.com/Xhy333/QuantumultX/refs/heads/main/ZDH/Tangdaren.js, tag=汤小嘟养成记, img-url=https://raw.githubusercontent.com/Xhy333/QuantumultX/main/icon/Tangdaren.png, enabled=true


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
📌 兑换：默认只读，报告里列「币够的商品 [id]名称 价格」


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



















































(async () => {
  // ================== 基础配置 ==================
  const HOST = "https://31536475456-tangdaren-pod.app.weimobcloud.com";
  const APP_ID = "31536475456-tangdaren-pod";
  const PREFS_KEY = "QH_TDR";
  const CK_PREFIX = "QH_TDR_CK_";
  const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.70(0x1800463a) NetType/WIFI Language/zh_CN miniProgram/wx532ecb3bdaaf92f9";

  // 自动化开关（不需要就改成 false）
  const CFG = {
    autoInteract: true,     // 自动完成每日互动：打扫 / 喂食 / 抚摸 / 喂水（各 1 次/天）
    autoShare: true,        // 自动完成「分享」任务（领分享奖励）
    autoCollectFull: true,  // 满级小猪自动「留养至图鉴」（腾出栏位，不卖猪）
    autoDrawBox: true,      // 栏位空且嘟嘟币够时自动开盲盒
    interactDelay: 1800,    // 每次请求间隔 ms
    maxRetry: 2,            // 单个接口失败重试次数
    concurrency: 3,         // 多账号并发数（1 = 串行）
    showExchange: true,     // 报告里列出能兑换的礼品（只读，不下单）
  };

  // ================== BoxJs 覆盖（不填就用上面的默认值） ==================
  const pref = (k) => {
    try {
      return $prefs.valueForKey(k);
    } catch (e) {
      return null;
    }
  };
  const prefBool = (k, d) => {
    const v = pref(k);
    if (v === null || v === undefined || v === "") return d;
    return String(v) === "true" || String(v) === "1";
  };
  const prefNum = (k, d) => {
    const v = pref(k);
    if (v === null || v === undefined || v === "") return d;
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  CFG.autoInteract = prefBool("QH_TDR_autoInteract", CFG.autoInteract);
  CFG.autoShare = prefBool("QH_TDR_autoShare", CFG.autoShare);
  CFG.autoCollectFull = prefBool("QH_TDR_autoCollectFull", CFG.autoCollectFull);
  CFG.autoDrawBox = prefBool("QH_TDR_autoDrawBox", CFG.autoDrawBox);
  CFG.concurrency = Math.max(1, Math.min(10, prefNum("QH_TDR_concurrency", CFG.concurrency)));
  CFG.showExchange = prefBool("QH_TDR_showExchange", CFG.showExchange);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const request = (opt) => new Promise((res, rej) => $task.fetch(opt).then((r) => res(r)).catch((e) => rej(e)));

  // ================== MITM 自动抓取 ==================
  // 两个入口都支持：script-request-header（从 URL/body/头拿 wid）
  //                 script-response-body（从 login 响应里直接拿 wid + token）
  const hasResponse = typeof $response !== "undefined" && $response;
  const hasRequest = typeof $request !== "undefined" && $request;
  const dbg = prefBool("QH_TDR_DEBUG", false);
  const BS = String.fromCharCode(92);

  const saveCk = (wid, token, from) => {
    if (!wid || !/\d{4,}/.test(String(wid))) return false;
    let old = {};
    try {
      old = JSON.parse($prefs.valueForKey(CK_PREFIX + wid) || "{}") || {};
    } catch (err) {
      old = {};
    }
    const finalToken = token || old.token || "";
    $prefs.setValueForKey(JSON.stringify({ wid: wid, token: finalToken, savedAt: Date.now() }), CK_PREFIX + wid);
    let list = ($prefs.valueForKey(PREFS_KEY) || "").split("&").map((t) => t.trim()).filter((t) => t);
    if (finalToken) {
      const cleaned = list.filter((x) => !(x.charAt(0) === "#" && x.slice(1) === finalToken));
      if (cleaned.length !== list.length) {
        list = cleaned;
        $prefs.setValueForKey(list.join("&"), PREFS_KEY);
      }
    }
    if (list.indexOf(String(wid)) < 0) {
      list.push(String(wid));
      $prefs.setValueForKey(list.join("&"), PREFS_KEY);
      $notify("汤小嘟", "抓取成功", "🟢 新增账号 wid=" + wid + "\n共 " + list.length + " 个账号");
    }
    console.log("🟢 抓取 wid=" + wid + " token=" + (finalToken ? "有" : "无") + " 来源=" + from);
    return true;
  };

  // 只有 token、没有 wid 时的兜底账号（形如 "#token"），后续请求直接用 token
  const NL = String.fromCharCode(10);
  const saveTokenOnly = (token) => {
    if (!token || String(token).length < 12) return false;
    const list = ($prefs.valueForKey(PREFS_KEY) || "").split("&").map((t) => t.trim()).filter((t) => t);
    const keep = list.filter((x) => x.charAt(0) !== "#");
    if (keep.indexOf("#" + token) >= 0) return false;
    keep.push("#" + token);
    $prefs.setValueForKey(keep.join("&"), PREFS_KEY);
    $notify("汤小嘟", "抓到 token", "没认出 wid，先用 token 模式" + NL + String(token).slice(0, 18) + "..." + NL + "下次进游戏若出现 wid 会自动补全");
    console.log("🟡 仅抓到 token，已按 token 模式入库");
    return true;
  };

  const maybeReportHost = (host, url) => {
    const seenKey = "QH_TDR_SEEN_" + host;
    if ($prefs.valueForKey(seenKey)) return;
    $prefs.setValueForKey("1", seenKey);
    $notify("汤小嘟", "发现接口主机", "主机: " + host + "\n路径: " + String(url || "").split("?")[0].slice(0, 90) + "\n把这行发我，我补匹配规则");
  };

  // 任意层级找 wid 类字段（user/info 等响应里常带）
  const findWidDeep = (obj, depth) => {
    if (!obj || depth > 5) return "";
    if (Array.isArray(obj)) {
      for (const it of obj) {
        const r = findWidDeep(it, depth + 1);
        if (r) return r;
      }
      return "";
    }
    if (typeof obj !== "object") return "";
    const keys = ["wid", "wxWid", "userWid", "wmWid", "widStr"];
    for (const k of keys) {
      const v = obj[k];
      if (v !== undefined && v !== null && /^\d{4,}$/.test(String(v))) return String(v);
    }
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      if (v && typeof v === "object") {
        const r = findWidDeep(v, depth + 1);
        if (r) return r;
      }
    }
    return "";
  };

  if (hasResponse) {
    try {
      const bodyStr = $response.body ? String($response.body) : "";
      let d = null;
      try {
        d = JSON.parse(bodyStr);
      } catch (err) {
        d = null;
      }
      if (d) {
        const data = d.data !== undefined && d.data !== null ? d.data : d;
        const tkRes = data && (data.token || data.accessToken || data.access_token);
        const tkReq = ($request && ($request.headers || {})["token"]) || (($request && ($request.headers || {})["Token"]) || "");
        const wd = findWidDeep(d, 0);
        if (wd && (tkRes || tkReq)) saveCk(wd, String(tkRes || tkReq), "响应体");
        else if (dbg) console.log("🎯 响应没 wid | " + String(($request && $request.url) || "").slice(0, 90) + " | " + bodyStr.slice(0, 160));
      } else if (dbg) {
        console.log("🎯 响应非 JSON: " + bodyStr.slice(0, 120));
      }
    } catch (e) {
      console.log("响应抓取异常: " + e.message);
    }
    $done({});
    return;
  }

  if (hasRequest) {
    try {
      const url = $request.url || "";
      const hdrs = $request.headers || {};
      const bodyStr = $request.body ? String($request.body) : "";
      const ref = hdrs["Referer"] || hdrs["referer"] || "";
      const token = hdrs["token"] || hdrs["Token"] || hdrs["authorization"] || "";
      const host = (url.match(/^https?:[\/]{2}([^/]+)/) || [])[1] || "";
      const bodyFlat = bodyStr.split(BS).join("");

      const pick = (str, re) => {
        const m = String(str || "").match(re);
        return m ? m[1] : "";
      };
      let wid =
        pick(url, /[?&](?:wid|wxWid|userWid|wmWid)=(\d{4,})/i) ||
        pick(ref, /[?&](?:wid|wxWid|userWid|wmWid)=(\d{4,})/i) ||
        pick(bodyFlat, /"wid"\s*:\s*"?(\d{4,})"?/i) ||
        pick(bodyFlat, /[?&]wid=(\d{4,})/i);
      if (!wid) {
        const hw = String(hdrs["x-wid"] || hdrs["wid"] || hdrs["x-wx-wid"] || "");
        if (/^\d{4,}$/.test(hw)) wid = hw;
      }
      if (!wid) {
        try {
          wid = pick(decodeURIComponent(url), /[?&]wid=(\d{4,})/i);
        } catch (err) {
          wid = "";
        }
      }

      if (wid) {
        saveCk(wid, token, "请求头");
      } else if (/[/]h5[/]/.test(url) || (token && /weimob/i.test(host))) {
        if (token) saveTokenOnly(token);
        if (dbg) {
          console.log("🎯 未取到wid | " + url + "\n headers=" + JSON.stringify(hdrs).slice(0, 400) + "\n body=" + bodyStr.slice(0, 200));
        }
        maybeReportHost(host, url);
      }
    } catch (e) {
      console.log("抓取异常: " + e.message);
    }
    $done({});
    return;
  }

  // ================== 加解密 ==================
  const cryptoOK = () =>
    typeof crypto !== "undefined" &&
    crypto.subtle &&
    typeof crypto.getRandomValues === "function" &&
    typeof atob === "function" &&
    typeof btoa === "function" &&
    typeof TextEncoder !== "undefined";

  const b64ToBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const bytesToB64 = (bytes) => {
    let s = "";
    new Uint8Array(bytes).forEach((x) => (s += String.fromCharCode(x)));
    return btoa(s);
  };

  let pubConfig = null; // { publicKey, headerName, headerValue }
  async function getPubConfig() {
    if (pubConfig) return pubConfig;
    const r = await request({
      url: HOST + "/h5/open/encrypt/public-key",
      method: "GET",
      headers: { "User-Agent": UA, "cloud-app-id": APP_ID, "content-type": "application/json" },
    });
    const d = JSON.parse(r.body);
    const cfg = (d && d.data) || d || {};
    if (!cfg.publicKey || !cfg.headerName) throw new Error("公钥配置缺失");
    pubConfig = {
      publicKey: cfg.publicKey,
      headerName: cfg.headerName,
      headerValue: cfg.headerValue || "true",
    };
    return pubConfig;
  }

  // RSA-OAEP-256(公钥加密 AES key) + AES-256-GCM(加密 body)，与小程序 wm-request 一致
  async function encryptBody(data) {
    const cfg = await getPubConfig();
    const rsaKey = await crypto.subtle.importKey(
      "spki",
      b64ToBytes(cfg.publicKey),
      { name: "RSA-OAEP", hash: "SHA-256" },
      false,
      ["encrypt"]
    );
    const aesKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(data || {}));
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, aesKey, encoded);
    const rawAesKey = await crypto.subtle.exportKey("raw", aesKey);
    const encryptedKey = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, rsaKey, rawAesKey);
    return {
      payload: {
        key: bytesToB64(new Uint8Array(encryptedKey)),
        iv: bytesToB64(new Uint8Array(iv)),
        data: bytesToB64(new Uint8Array(encrypted)),
      },
      headerName: cfg.headerName,
      headerValue: cfg.headerValue,
    };
  }

  // ================== 请求封装 ==================
  const buildHeaders = (token) => {
    const h = {
      "User-Agent": UA,
      "content-type": "application/json",
      "cloud-app-id": APP_ID,
      "Origin": HOST,
      "Referer": "https://servicewechat.com/wx532ecb3bdaaf92f9/306/page-frame.html",
      "Accept": "application/json, text/plain, */*",
      "Accept-Language": "zh-CN,zh-Hans;q=0.9",
    };
    if (token) h.token = token;
    return h;
  };

  // 统一解析：{code:{errcode,errmsg},data} / {code:200,msg,data}
  const parseResp = (raw) => {
    let d;
    try {
      d = JSON.parse(raw);
    } catch (e) {
      return { ok: false, errcode: "BAD_JSON", errmsg: String(raw).slice(0, 120), data: null };
    }
    let errcode = "0", errmsg = "", ok = false;
    if (d && d.code && typeof d.code === "object") {
      errcode = String(d.code.errcode === undefined ? "" : d.code.errcode);
      errmsg = d.code.errmsg || "";
      ok = errcode === "0";
    } else if (d && typeof d.code !== "undefined") {
      errcode = String(d.code);
      errmsg = d.msg || "";
      ok = errcode === "200";
    } else {
      ok = !!(d && (d.data || d.token));
    }
    return { ok: ok, errcode: errcode, errmsg: errmsg, data: (d && d.data !== undefined ? d.data : d) || null };
  };

  const needChangeCryptMode = (r) =>
    /解密|加密|decrypt|encrypt|payload|参数解析|解析失败|PARAM/i.test(
      String((r && r.errmsg) || "") + " " + String((r && r.errcode) || "")
    );

  async function api(path, opt) {
    const o = opt || {};
    const method = String(o.method || "GET").toUpperCase();
    const data = Object.assign({}, o.data || {});
    if (o.wid && (data.wid === undefined || data.wid === "")) data.wid = o.wid;

    let url = HOST + path;
    if (method === "GET") {
      const kv = Object.keys(data)
        .filter((k) => data[k] !== undefined && data[k] !== null && data[k] !== "")
        .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(data[k]));
      if (kv.length) url += (path.indexOf("?") >= 0 ? "&" : "?") + kv.join("&");
    }

    const fire = async (enc) => {
      const headers = buildHeaders(o.token);
      let body;
      if (method !== "GET") {
        if (enc) {
          const e = await encryptBody(data);
          headers[e.headerName] = e.headerValue;
          body = JSON.stringify(e.payload);
        } else {
          body = JSON.stringify(data);
        }
      }
      const r = await request({ url: url, method: method, headers: headers, body: body });
      return parseResp(r.body);
    };

    const canEnc = method !== "GET" && cryptoOK();
    let res;
    try {
      res = await fire(canEnc);
    } catch (e) {
      // 加密链路本身出错（无 Web Crypto / 公钥异常）→ 降级明文再试一次
      if (canEnc) {
        try {
          res = await fire(false);
        } catch (e2) {
          res = { ok: false, errcode: "NETWORK", errmsg: String((e2 && e2.message) || e2), data: null };
        }
      } else {
        res = { ok: false, errcode: "NETWORK", errmsg: String((e && e.message) || e), data: null };
      }
    }
    // 加解密模式不对就换一种再试
    if (!res.ok && method !== "GET" && needChangeCryptMode(res)) {
      try {
        const alt = await fire(!canEnc);
        if (alt.ok || !needChangeCryptMode(alt)) res = alt;
      } catch (e) {
        /* 忽略，保留第一次结果 */
      }
    }
    return res;
  }

  // ================== 业务接口 ==================
  const TASK_NAME = { CLEAN: "打扫", FEED: "喂食", STROKE: "抚摸", WATER: "喂水", SHARE: "分享" };
  const DAILY_TASKS = ["CLEAN", "FEED", "STROKE", "WATER"];

  async function login(wid) {
    const r = await api("/h5/open/login", { method: "POST", wid: wid, data: { wid: wid, queryCardStatus: true } });
    if (!r.ok) throw new Error(r.errmsg || "登录失败 " + r.errcode);
    const d = r.data || {};
    if (!d.token) throw new Error("登录返回无 token");
    return {
      token: d.token,
      wid: d.wid || wid,
      cardStatus: d.cardStatus === undefined ? null : String(d.cardStatus),
      raw: d,
    };
  }

  const getUserInfo = (token, wid) => api("/h5/user/info", { token: token, wid: wid });
  const getGameConfig = (token, wid) => api("/h5/game-config/rarePigProbability", { token: token, wid: wid });
  const getCollection = (token, wid) => api("/h5/collection/statistics", { token: token, wid: wid });

  const completeTask = (taskType, token, wid) =>
    api("/h5/task/complete", { method: "POST", token: token, wid: wid, data: { taskType: taskType } });

  const collectPig = (pigId, token, wid) =>
    api("/h5/pig/collect", { method: "POST", token: token, wid: wid, data: { pigId: pigId } });

  const drawBox = (token, wid) => api("/h5/blindBox/draw", { method: "POST", token: token, wid: wid, data: {} });

  const getProducts = (token, wid, page, pageSize) =>
    api("/h5/exchange-product/page", {
      token: token,
      wid: wid,
      data: { page: page || 1, pageSize: pageSize || 20 },
    });

  const num = (v, d) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  // ================== 单账号处理 ==================
  const processUser = async (entry, idx) => {
    const parts = String(entry).split("#");
    const wid = (parts[0] || "").trim();
    const manualToken = (parts[1] || "").trim();
    const tokenOnly = !wid && !!manualToken;
    const logs = [
      "🕐 账号" + idx + (wid ? ": wid=" + wid : manualToken ? ": token=" + manualToken.slice(0, 12) + "…" : ": 空"),
    ];

    if (!wid && !manualToken) {
      logs.push("⚠️ wid/token 都为空，请重新用 MITM 抓取");
      return logs;
    }

    // 1. 登录（有 wid 才登录；只有 token 时直接用它）
    let token = manualToken;
    let cardStatus = null;
    if (tokenOnly) {
      logs.push("🔑 token 模式（没拿到 wid，跳过登录）");
    } else {
      try {
        const loginInfo = await login(wid);
        token = loginInfo.token;
        cardStatus = loginInfo.cardStatus;
        logs.push("✅ 登录成功" + (cardStatus === null ? "" : cardStatus === "1" ? "（已开卡）" : "（未开卡，仅查看）"));
      } catch (e) {
        if (!token) {
          const ck = $prefs.valueForKey(CK_PREFIX + wid);
          if (ck) {
            try {
              token = JSON.parse(ck).token || "";
            } catch (err) {
              token = "";
            }
          }
        }
        if (!token) {
          logs.push("❌ 登录失败: " + e.message);
          return logs;
        }
        logs.push("⚠️ 登录失败（" + e.message + "），改用缓存 token");
      }
    }

    // 2. 读取用户数据
    let info = await getUserInfo(token, wid);
    if (!info.ok && String(info.errcode).indexOf("LOGIN_REQUIRED") >= 0 && !tokenOnly) {
      try {
        const again = await login(wid);
        token = again.token;
        cardStatus = again.cardStatus;
        info = await getUserInfo(token, wid);
      } catch (e) {
        logs.push("❌ 重新登录失败: " + e.message);
      }
    }
    if (!info.ok) {
      logs.push("❌ 读取状态失败: " + (info.errmsg || info.errcode));
      return logs;
    }

    let d = info.data || {};
    let completed = Array.isArray(d.completedInteractionTypes)
      ? d.completedInteractionTypes.map((x) => String(x).toUpperCase())
      : [];
    let pig = d.currentPig || null;
    let pigId = pig && pig.pigId !== undefined ? pig.pigId : d.currentPigId;
    let level = pig ? Math.max(1, Math.min(3, num(pig.levelNo, 1))) : num(d.levelNo, 1);
    let pigStatus = pig ? num(pig.pigStatus, 0) : 0;
    let coin = num(d.coinBalance, 0);
    let hasPig = !!pig || (d.currentPigId !== undefined && d.currentPigId !== null);
    let dailyDone = DAILY_TASKS.filter((t) => completed.indexOf(t) >= 0).length;

    // 3. 游戏参数
    let gameCfg = { interactionCoinReward: 0, shareCoinReward: 0, blindBoxCoinCost: 0, rarePigProbability: 0 };
    try {
      const c = await getGameConfig(token, wid);
      if (c.ok && c.data) {
        gameCfg.interactionCoinReward = num(c.data.interactionCoinReward, 0);
        gameCfg.shareCoinReward = num(c.data.shareCoinReward, 0);
        gameCfg.blindBoxCoinCost = num(c.data.blindBoxCoinCost, 0);
        gameCfg.rarePigProbability = num(c.data.rarePigProbability, 0);
      }
    } catch (e) {
      /* 参数读不到不影响主流程 */
    }

    const statusLine = hasPig
      ? "🐷 Lv." + level + (pigStatus === 2 ? " 满级" : "") + (pig && pig.pigNo ? " 编号" + pig.pigNo : "") + " | 🪙" + coin + " 嘟嘟币 | 今日互动 " + dailyDone + "/4"
      : "🐷 栏位空（还没有小猪） | 🪙" + coin + " 嘟嘟币 | 今日互动 " + dailyDone + "/4";
    logs.push(statusLine);
    if (gameCfg.interactionCoinReward || gameCfg.shareCoinReward) {
      logs.push("📋 参数: 互动 +" + gameCfg.interactionCoinReward + "/次，分享 +" + gameCfg.shareCoinReward + "，盲盒 " + gameCfg.blindBoxCoinCost + " 币");
    }

    let fullLevel = pigStatus === 2;

    // 4. 自动互动
    if (CFG.autoInteract && hasPig && !fullLevel && cardStatus !== "0") {
      const todo = DAILY_TASKS.filter((t) => completed.indexOf(t) < 0);
      if (!todo.length) {
        logs.push("⏹️ 今日互动已全部完成");
      } else {
        logs.push("🔄 自动互动: 待做 " + todo.map((t) => TASK_NAME[t]).join("、"));
      }
      for (const t of todo) {
        if (fullLevel) break;
        let r = null;
        for (let i = 0; i < CFG.maxRetry; i++) {
          r = await completeTask(t, token, wid);
          if (r.ok) break;
          await sleep(600);
        }
        if (r && r.ok) {
          const rw = r.data || {};
          coin = num(rw.coinBalance, coin);
          if (rw.pigLevel !== undefined) level = Math.max(1, Math.min(3, num(rw.pigLevel, level)));
          if (rw.fullLevel === true) fullLevel = true;
          completed.push(t);
          logs.push(
            "   ✅ " +
              TASK_NAME[t] +
              " +" +
              num(rw.rewardCoin, gameCfg.interactionCoinReward) +
              " 币" +
              (rw.upgraded === true ? "（升级到 Lv." + level + "）" : "") +
              (rw.fullLevel === true ? "（已满级）" : "")
          );
        } else {
          logs.push("   ❌ " + TASK_NAME[t] + " 失败: " + ((r && (r.errmsg || r.errcode)) || "未知"));
        }
        await sleep(CFG.interactDelay);
      }
    } else if (!hasPig) {
      logs.push("⏭️ 没有小猪，跳过互动");
    } else if (fullLevel) {
      logs.push("⏭️ 小猪已满级，等待收猪");
    } else if (cardStatus === "0") {
      logs.push("⏭️ 未开卡，跳过互动");
    }

    // 5. 分享任务
    if (CFG.autoShare && completed.indexOf("SHARE") < 0 && cardStatus !== "0") {
      const r = await completeTask("SHARE", token, wid);
      if (r && r.ok) {
        const rw = r.data || {};
        coin = num(rw.coinBalance, coin);
        completed.push("SHARE");
        logs.push("   ✅ 分享任务 +" + num(rw.rewardCoin, gameCfg.shareCoinReward) + " 币");
      } else {
        logs.push("   ⚠️ 分享任务未完成: " + ((r && (r.errmsg || r.errcode)) || "未知"));
      }
      await sleep(CFG.interactDelay);
    }

    // 6. 满级小猪 → 留养图鉴
    if ((fullLevel || pigStatus === 2) && hasPig && pigId !== undefined && pigId !== null) {
      if (CFG.autoCollectFull) {
        const r = await collectPig(pigId, token, wid);
        if (r && r.ok) {
          logs.push("   ✅ 满级小猪已留养至图鉴（pigId=" + pigId + "）");
          hasPig = false;
          await sleep(CFG.interactDelay);
        } else {
          logs.push("   ❌ 留养失败: " + ((r && (r.errmsg || r.errcode)) || "未知"));
        }
      } else {
        logs.push("   ⏭️ 小猪已满级，请手动选择「留养图鉴」或「出栏」");
      }
    }

    // 7. 栏位空 → 开盲盒
    if (!hasPig && CFG.autoDrawBox && cardStatus !== "0") {
      if (gameCfg.blindBoxCoinCost <= 0) {
        logs.push("⏭️ 盲盒暂未开放");
      } else if (coin < gameCfg.blindBoxCoinCost) {
        logs.push("⏭️ 嘟嘟币不足（" + coin + "/" + gameCfg.blindBoxCoinCost + "），跳过开盒");
      } else {
        const r = await drawBox(token, wid);
        if (r && r.ok) {
          logs.push("   🎁 已开盲盒，消耗 " + gameCfg.blindBoxCoinCost + " 币");
          await sleep(CFG.interactDelay);
          // 新小猪到位，把今天还没做的互动补上
          if (CFG.autoInteract) {
            try {
              const nf = await getUserInfo(token, wid);
              if (nf.ok && nf.data) {
                const nd = nf.data;
                const doneT = (nd.completedInteractionTypes || []).map((x) => String(x).toUpperCase());
                const rest = DAILY_TASKS.filter((t) => doneT.indexOf(t) < 0);
                if (nd.currentPig && rest.length) {
                  logs.push("🔄 新小猪到位，补做今日互动: " + rest.map((t) => TASK_NAME[t]).join("、"));
                  for (const t of rest) {
                    const rr = await completeTask(t, token, wid);
                    if (rr && rr.ok) {
                      const rw = rr.data || {};
                      coin = num(rw.coinBalance, coin);
                      logs.push(
                        "   ✅ " + TASK_NAME[t] + " +" + num(rw.rewardCoin, gameCfg.interactionCoinReward) + " 币" +
                        (rw.upgraded === true ? "（升级到 Lv." + num(rw.pigLevel, 1) + "）" : "") +
                        (rw.fullLevel === true ? "（已满级）" : "")
                      );
                      if (rw.fullLevel === true) break;
                    } else {
                      logs.push("   ❌ " + TASK_NAME[t] + " 失败: " + ((rr && (rr.errmsg || rr.errcode)) || "未知"));
                    }
                    await sleep(CFG.interactDelay);
                  }
                }
              }
            } catch (e) {
              /* 忽略补做失败 */
            }
          }
        } else {
          logs.push("   ❌ 开盒失败: " + ((r && (r.errmsg || r.errcode)) || "未知"));
        }
      }
    }

    // 8. 最终状态
    try {
      const f = await getUserInfo(token, wid);
      if (f.ok && f.data) {
        const fd = f.data;
        const fpig = fd.currentPig || null;
        const fcoin = num(fd.coinBalance, coin);
        const flevel = fpig ? Math.max(1, Math.min(3, num(fpig.levelNo, 1))) : 0;
        const fdone = DAILY_TASKS.filter(
          (t) => (fd.completedInteractionTypes || []).map((x) => String(x).toUpperCase()).indexOf(t) >= 0
        ).length;
        logs.push("📊 最终: " + (fpig ? "Lv." + flevel + " 小猪" : "栏位空") + " | 🪙" + fcoin + " 币 | 今日互动 " + fdone + "/4");
        coin = fcoin;
      }
      const col = await getCollection(token, wid);
      if (col.ok && Array.isArray(col.data)) {
        const kinds = col.data.filter((x) => x && num(x.pigCount, 0) > 0).length;
        const total = col.data.reduce((s, x) => s + (x ? num(x.pigCount, 0) : 0), 0);
        logs.push("📚 图鉴: " + kinds + " 种 / 共 " + total + " 只");
      }
    } catch (e) {
      logs.push("📊 获取最终状态失败");
    }

    // 9. 兑换中心（只读，只列不下单）
    if (CFG.showExchange) {
      try {
        const pr = await getProducts(token, wid, 1, 20);
        if (pr.ok && pr.data) {
          const rows = Array.isArray(pr.data.data) ? pr.data.data : Array.isArray(pr.data) ? pr.data : [];
          if (!rows.length) {
            logs.push("🎁 兑换中心: 暂无可兑换商品");
          } else {
            const can = rows.filter((p) => num(p.coinPrice, 0) <= coin).sort((a, b) => num(a.coinPrice, 0) - num(b.coinPrice, 0));
            logs.push(
              "🎁 兑换中心: 共 " + rows.length + " 件，" +
                (can.length
                  ? "币够 " + can.slice(0, 4).map((p) => "[" + p.id + "]" + (p.productName || "") + " " + num(p.coinPrice, 0) + "币").join("；")
                  : "当前 " + coin + " 币一件都不够")
            );
          }
        }
      } catch (e) {
        /* 兑换中心异常不影响主流程 */
      }
    }

    return logs;
  };

  // ================== 主程序 ==================
  const list = ($prefs.valueForKey(PREFS_KEY) || "").split("&").map((t) => t.trim()).filter((t) => t);
  if (!list.length) {
    console.log("QH_TDR 无账号，请打开小程序自动抓取");
    $notify("汤小嘟", "", "QH_TDR 无账号，打开小程序自动抓取");
    $done();
    return;
  }

  console.log("共 " + list.length + " 个账号，开始检测（并发 " + CFG.concurrency + "）...");

  const mapLimit = async (items, limit, fn) => {
    const out = new Array(items.length);
    let cur = 0;
    const workers = [];
    const n = Math.max(1, Math.min(Number(limit) || 1, items.length));
    for (let w = 0; w < n; w++) {
      workers.push(
        (async () => {
          while (cur < items.length) {
            const i = cur++;
            try {
              out[i] = { ok: true, logs: await fn(items[i], i) };
            } catch (e) {
              out[i] = { ok: false, error: e };
            }
          }
        })()
      );
    }
    await Promise.all(workers);
    return out;
  };

  const results = await mapLimit(list, CFG.concurrency, (entry, i) => processUser(entry, i + 1));
  const all = [];
  results.forEach((r, i) => {
    if (r && r.ok) all.push.apply(all, r.logs);
    else all.push("❌ 账号" + (i + 1) + " 出错: " + ((r && r.error && r.error.message) || "未知"));
    all.push("");
  });

  const report = all.join("\n");
  console.log(report);
  $notify("汤小嘟 状态报告", list.length + "个账号", report);
  $done();
})();

