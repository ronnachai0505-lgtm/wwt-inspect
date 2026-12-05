// ข้อความเพิ่ม: ล็อกอิน/สมัคร/ผู้ดูแล/ธีม + นิยามพื้นที่ WWT ที่ล็อกไว้ (ค่า Q1–Q9/P1–P7 ห้ามเปลี่ยน)
(() => {
const add = {
  th: { torch: "ไฟฉาย", night: "โหมดกลางคืน", nativeCam: "ถ่ายด้วยกล้องเครื่อง (มีแฟลช)", nativeStale: "รูปนี้ไม่ได้ถ่ายเมื่อกี้ ให้ถ่ายใหม่ตอนนี้", login: "เข้าสู่ระบบ", signup: "สมัครใช้งาน", code: "รหัสพนักงาน", codePh: "เช่น CH-1232", pwd: "รหัสผ่าน", pwd2: "ยืนยันรหัสผ่าน", fullName: "ชื่อ-นามสกุล", haveAcc: "มีบัญชีแล้ว? เข้าสู่ระบบ", noAcc: "ยังไม่มีบัญชี? สมัครใช้งาน",
    adminCode: "รหัสผู้ดูแล (ถ้ามี)", pendTitle: "รอการอนุมัติ", pendMsg: "สมัครเรียบร้อย กรุณารอผู้ดูแลอนุมัติ แล้วจึงเข้าสู่ระบบได้", signedAdmin: "สร้างบัญชีผู้ดูแลแล้ว เข้าสู่ระบบได้เลย",
    eBad: "รหัสหรือรหัสผ่านไม่ถูกต้อง", ePend: "บัญชียังรอการอนุมัติ", eOff: "บัญชีนี้ถูกปิดใช้งาน", eLock: "ลองผิดหลายครั้ง รอ 10 นาทีแล้วลองใหม่", eShort: "รหัสผ่านอย่างน้อย 6 ตัว", eMatch: "รหัสผ่านไม่ตรงกัน", eExists: "รหัสพนักงานนี้มีอยู่แล้ว", eFill: "กรอกข้อมูลให้ครบ", eAuth: "หมดอายุการเข้าสู่ระบบ กรุณาเข้าใหม่", eNet: "เชื่อมต่อไม่ได้ ลองใหม่", eServer: "เกิดข้อผิดพลาด",
    logout: "ออกจากระบบ", profile: "บัญชีของฉัน", roleAdmin: "ผู้ดูแล", roleStaff: "พนักงาน", themeT: "ธีม", themeAuto: "อัตโนมัติ (ตามเวลา)", themeLight: "กลางวัน", themeDark: "กลางคืน", showPwd: "แสดง",
    tabAdmin: "จัดการ", usersT: "ผู้ใช้", pendingT: "รออนุมัติ", approve: "อนุมัติ", delUser: "ลบผู้ใช้ถาวร", delUserQ: "ลบ {n} ถาวร? ย้อนกลับไม่ได้ (รายงานเก่ายังอยู่)", reject: "ปฏิเสธ", disable: "ปิดใช้งาน", enable: "เปิดใช้งาน", resetPwd: "ตั้งรหัสผ่านใหม่", newPwd: "รหัสผ่านใหม่", makeAdmin: "ตั้งเป็นผู้ดูแล", makeStaff: "ตั้งเป็นพนักงาน", addUser: "เพิ่มผู้ใช้",
    areasT: "พื้นที่", addArea: "เพิ่มพื้นที่", editArea: "แก้ไขพื้นที่", areaName: "ชื่อพื้นที่", itemsT: "หัวข้อตรวจ", addItem: "เพิ่มหัวข้อ", itemName: "ชื่อหัวข้อ", needPhoto: "ต้องถ่ายรูป", hideItem: "ซ่อน", showItem: "แสดง", save: "บันทึก", cancel: "ยกเลิก", saved: "บันทึกแล้ว", locked: "พื้นที่หลัก (ล็อกหัวข้อ)",
    useGps: "ใช้ตำแหน่งปัจจุบันเป็นจุดอ้างอิง", refSet: "ตั้งจุดอ้างอิงแล้ว", refNone: "ยังไม่มีจุดอ้างอิง", chooseArea: "เลือกพื้นที่", targetPer: "เป้ารอบต่อกะ", noUsers: "ไม่มีรายการ", demoAcc: "บัญชีทดลอง", back: "ย้อนกลับ", loading: "กำลังโหลด…", off: "ปิด", on: "ใช้งาน", wait: "กรุณารอ…",
    nm: "ชื่อ (ไทย)", nmMy: "ชื่อ (พม่า)", nmZh: "ชื่อ (จีน)", roleT: "สิทธิ์", statusT: "สถานะ", sPending: "รออนุมัติ", sActive: "ใช้งาน", sDisabled: "ปิดใช้งาน" },
  my: { torch: "မီးထိုး", night: "ညအချိန်မုဒ်", nativeCam: "ဖုန်းကင်မရာဖြင့်ရိုက်မည် (ဖလက်ရှ်ပါ)", nativeStale: "ဤပုံကို ယခုမရိုက်ထားပါ၊ ထပ်ရိုက်ပါ", login: "ဝင်ရောက်မည်", signup: "စာရင်းသွင်းမည်", code: "ဝန်ထမ်းကုဒ်", codePh: "ဥပမာ CH-1232", pwd: "စကားဝှက်", pwd2: "စကားဝှက် အတည်ပြု", fullName: "အမည်အပြည့်အစုံ", haveAcc: "အကောင့်ရှိပြီလား? ဝင်ရောက်ပါ", noAcc: "အကောင့်မရှိသေးလား? စာရင်းသွင်းပါ",
    adminCode: "စီမံခန့်ခွဲသူကုဒ် (ရှိလျှင်)", pendTitle: "အတည်ပြုရန် စောင့်ဆိုင်းနေသည်", pendMsg: "စာရင်းသွင်းပြီးပါပြီ။ စီမံခန့်ခွဲသူ အတည်ပြုပြီးမှ ဝင်နိုင်ပါမည်", signedAdmin: "စီမံခန့်ခွဲသူအကောင့် ဖန်တီးပြီး၊ ဝင်ရောက်နိုင်ပါပြီ",
    eBad: "ကုဒ် သို့မဟုတ် စကားဝှက် မှားနေသည်", ePend: "အကောင့်ကို အတည်ပြုရန် စောင့်နေသည်", eOff: "ဤအကောင့်ကို ပိတ်ထားသည်", eLock: "အကြိမ်များစွာ မှားသည်၊ ၁၀ မိနစ်စောင့်ပါ", eShort: "စကားဝှက် အနည်းဆုံး ၆ လုံး", eMatch: "စကားဝှက် မတူပါ", eExists: "ဤကုဒ်ရှိပြီးသား", eFill: "အချက်အလက် ပြည့်စုံစွာဖြည့်ပါ", eAuth: "ဝင်ရောက်မှု သက်တမ်းကုန်၊ ပြန်ဝင်ပါ", eNet: "ချိတ်ဆက်၍မရ၊ ပြန်စမ်းပါ", eServer: "အမှားဖြစ်သည်",
    logout: "ထွက်မည်", profile: "ကျွန်ုပ်အကောင့်", roleAdmin: "စီမံခန့်ခွဲသူ", roleStaff: "ဝန်ထမ်း", themeT: "အရောင်ပုံစံ", themeAuto: "အလိုအလျောက် (အချိန်အလိုက်)", themeLight: "နေ့", themeDark: "ည", showPwd: "ပြ",
    tabAdmin: "စီမံ", usersT: "အသုံးပြုသူ", pendingT: "အတည်ပြုရန်", approve: "အတည်ပြု", delUser: "အသုံးပြုသူကို အပြီးဖျက်", delUserQ: "{n} ကို အပြီးဖျက်မလား? ပြန်မရနိုင်ပါ (အစီရင်ခံစာဟောင်းများ ကျန်ရှိမည်)", reject: "ပယ်ချ", disable: "ပိတ်မည်", enable: "ဖွင့်မည်", resetPwd: "စကားဝှက်အသစ်", newPwd: "စကားဝှက်အသစ်", makeAdmin: "စီမံခန့်ခွဲသူ ပြုလုပ်", makeStaff: "ဝန်ထမ်း ပြုလုပ်", addUser: "အသုံးပြုသူ ထည့်",
    areasT: "နေရာများ", addArea: "နေရာ ထည့်", editArea: "နေရာ ပြင်", areaName: "နေရာအမည်", itemsT: "စစ်ဆေးချက်များ", addItem: "ချက်ထည့်", itemName: "ချက်အမည်", needPhoto: "ဓာတ်ပုံလို", hideItem: "ဖျောက်", showItem: "ပြ", save: "သိမ်းမည်", cancel: "မလုပ်တော့", saved: "သိမ်းပြီး", locked: "အဓိကနေရာ (စစ်ဆေးချက် ပြင်၍မရ)",
    useGps: "လက်ရှိတည်နေရာကို အကိုးအကားထား", refSet: "အကိုးအကား သတ်မှတ်ပြီး", refNone: "အကိုးအကား မရှိသေး", chooseArea: "နေရာရွေးပါ", targetPer: "တစ်အဖွဲ့ ပန်းတိုင်", noUsers: "မရှိပါ", demoAcc: "စမ်းသပ်အကောင့်", back: "နောက်သို့", loading: "ဖွင့်နေသည်…", off: "ပိတ်", on: "ဖွင့်", wait: "ခဏစောင့်ပါ…",
    nm: "အမည် (ထိုင်း)", nmMy: "အမည် (မြန်မာ)", nmZh: "အမည် (တရုတ်)", roleT: "အခွင့်အရေး", statusT: "အခြေအနေ", sPending: "အတည်ပြုရန်", sActive: "အသုံးပြုနေ", sDisabled: "ပိတ်ထား" },
  zh: { torch: "手电筒", night: "夜间模式", nativeCam: "用系统相机拍摄（可开闪光灯）", nativeStale: "这张照片不是刚刚拍的，请重新拍摄", login: "登录", signup: "注册", code: "员工编号", codePh: "例如 CH-1232", pwd: "密码", pwd2: "确认密码", fullName: "姓名", haveAcc: "已有账号？去登录", noAcc: "没有账号？去注册",
    adminCode: "管理员代码（如有）", pendTitle: "等待审批", pendMsg: "注册成功，请等待管理员批准后再登录", signedAdmin: "管理员账号已创建，可直接登录",
    eBad: "编号或密码不正确", ePend: "账号尚待审批", eOff: "该账号已被停用", eLock: "错误次数过多，请10分钟后再试", eShort: "密码至少6位", eMatch: "两次密码不一致", eExists: "该员工编号已存在", eFill: "请填写完整", eAuth: "登录已过期，请重新登录", eNet: "无法连接，请重试", eServer: "发生错误",
    logout: "退出登录", profile: "我的账号", roleAdmin: "管理员", roleStaff: "员工", themeT: "主题", themeAuto: "自动（按时间）", themeLight: "白天", themeDark: "夜间", showPwd: "显示",
    tabAdmin: "管理", usersT: "用户", pendingT: "待审批", approve: "批准", delUser: "永久删除用户", delUserQ: "永久删除 {n}？无法撤销（旧报告保留）", reject: "拒绝", disable: "停用", enable: "启用", resetPwd: "重设密码", newPwd: "新密码", makeAdmin: "设为管理员", makeStaff: "设为员工", addUser: "添加用户",
    areasT: "区域", addArea: "添加区域", editArea: "编辑区域", areaName: "区域名称", itemsT: "检查项", addItem: "添加检查项", itemName: "检查项名称", needPhoto: "必须拍照", hideItem: "隐藏", showItem: "显示", save: "保存", cancel: "取消", saved: "已保存", locked: "主要区域（检查项已锁定）",
    useGps: "用当前位置作为参考点", refSet: "已设置参考点", refNone: "未设置参考点", chooseArea: "选择区域", targetPer: "每班目标次数", noUsers: "暂无", demoAcc: "体验账号", back: "返回", loading: "加载中…", off: "关", on: "开", wait: "请稍候…",
    nm: "名称（泰语）", nmMy: "名称（缅语）", nmZh: "名称（中文）", roleT: "权限", statusT: "状态", sPending: "待审批", sActive: "使用中", sDisabled: "已停用" }
};
for (const l of ["th", "my", "zh"]) Object.assign(T[l], add[l]);

const L3 = (q, i) => ({ th: window.optLabels(q, "th")[i], my: window.optLabels(q, "my")[i], zh: window.optLabels(q, "zh")[i] });
window.WWT_AREA = { id: "WWT", builtin: true, active: true, target: 2, ref: { lat: null, lng: null, radiusM: 150 },
  name: { th: "บ่อบำบัดน้ำเสีย", my: "ရေဆိုးသန့်စင်ကန်", zh: "污水处理池" },
  items: STEPS.map(s => ({ k: s.q, p: s.p, ic: s.ic, t: { th: T.th.q[s.q], my: T.my.q[s.q], zh: T.zh.q[s.q] }, sub: { th: T.th.qSub[s.q] || "", my: T.my.qSub[s.q] || "", zh: T.zh.qSub[s.q] || "" }, v: s.v, l: s.v.map((_, i) => L3(s.q, i)) })) };
// รูปแบบตัวเลือกของหัวข้อที่ผู้ดูแลเพิ่มเอง: ปกติ / มีปัญหา
window.BIN_V = ["ပုံမှန်", "ပြဿနာရှိ"];
window.BIN_L = [{ th: "ปกติ", my: "ပုံမှန်", zh: "正常" }, { th: "มีปัญหา", my: "ပြဿနာရှိ", zh: "有问题" }];
})();
