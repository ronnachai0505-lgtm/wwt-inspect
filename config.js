// ตั้งค่าแอป (แก้ไฟล์นี้ที่เดียว) — ไม่มีรหัสลับในไฟล์นี้ ผู้ใช้ล็อกอินด้วยรหัสพนักงาน+รหัสผ่าน ตรวจที่เซิร์ฟเวอร์
window.APP_CONFIG = {
  MODE: "api",                  // "api" = ต่อ Apps Script จริง | "demo" = ข้อมูลทดลองในเครื่อง
  API_URL: "https://script.google.com/macros/s/AKfycbwy90oiqtS1wQMEuzHGm60CspwX16k2B8h1Jur8V4-_BG0xUuqwzyER0TgqMIAY_fU/exec",                  // URL ของ Apps Script Web App (ลงท้าย /exec)
  TARGET_PER_SHIFT: 2,
  PHOTO: { maxWidth: 1280, quality: 0.72 },
  GPS_MAX_ACCURACY_M: 100,
  ALLOW_FILE_FALLBACK: false    // true = ถ้าเปิดกล้องสดไม่ได้ ให้ถ่ายผ่านช่องไฟล์ (ใช้ตอนทดลองเท่านั้น)
};
