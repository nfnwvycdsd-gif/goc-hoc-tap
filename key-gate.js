(() => {
  const overlay = document.getElementById("keyGate");
  const form = document.getElementById("keyGateForm");
  const input = document.getElementById("keyGateInput");
  const message = document.getElementById("keyGateMessage");
  const button = document.getElementById("keyGateSubmit");
  const STORAGE_KEY = "ght_access_key_v1";

  function setMessage(text, error = false) {
    message.textContent = text;
    message.style.color = error ? "#b4233f" : "var(--xanh)";
  }

  function firebaseReady() {
    const config = window.FIREBASE_CONFIG;
    return window.firebase && config && config.apiKey && !config.apiKey.startsWith("PASTE_") && !config.projectId.startsWith("PASTE_");
  }

  async function hashKey(key) {
    const bytes = new TextEncoder().encode(key.trim().toUpperCase());
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
  }

  async function verifyKey(key) {
    if (!firebaseReady()) throw new Error("Firebase chưa được cấu hình. Chủ web cần hoàn tất kết nối Firebase trước.");
    if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG);
    const snapshot = await firebase.firestore().collection("accessKeys").doc(await hashKey(key)).get();
    if (!snapshot.exists) return false;
    const data = snapshot.data();
    return data.active === true && (!data.expiresAt || data.expiresAt.toDate() > new Date());
  }

  async function check(key, remember) {
    button.disabled = true;
    setMessage("Đang kiểm tra key...");
    try {
      if (await verifyKey(key)) {
        if (remember) localStorage.setItem(STORAGE_KEY, key.trim().toUpperCase());
        overlay.remove();
      } else {
        localStorage.removeItem(STORAGE_KEY);
        setMessage("Key không đúng, đã hết hạn hoặc đã bị khóa.", true);
      }
    } catch (error) {
      setMessage(error.message || "Chưa kết nối được máy chủ kiểm tra key.", true);
    } finally {
      button.disabled = false;
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    check(input.value, true);
  });

  const savedKey = localStorage.getItem(STORAGE_KEY);
  if (savedKey) check(savedKey, true);
})();
