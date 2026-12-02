document.addEventListener("DOMContentLoaded", async () => {
  const sceneEl = document.getElementById("ar-scene");
  const targetEl = document.getElementById("arduino-target");

  // Elemen UI
  const homeScreen = document.getElementById("home-screen");
  const permissionScreen = document.getElementById("permission-screen");
  const guideModal = document.getElementById("guide-modal");
  const arOverlay = document.getElementById("ar-overlay");
  const scanGuide = document.getElementById("scan-guide");
  const scanStatusText = document.getElementById("scan-status-text");
  const detectedHint = document.getElementById("detected-hint");
  const pinModal = document.getElementById("pin-modal");

  // Elemen Auto-Freeze
  const frozenContainer = document.getElementById("frozen-container");
  const frozenCanvas = document.getElementById("frozen-canvas");
  const frozenPinsLayer = document.getElementById("frozen-pins-layer");
  const flashEffect = document.getElementById("flash-effect");

  // Tombol
  const btnStart = document.getElementById("btn-start");
  const btnGuide = document.getElementById("btn-guide");
  const btnCloseGuide = document.getElementById("btn-close-guide");
  const btnRetryCam = document.getElementById("btn-retry-cam");
  const btnBackHome = document.getElementById("btn-back-home");
  const btnRescan = document.getElementById("btn-rescan");
  const btnClosePin = document.getElementById("btn-close-pin");

  let pinsData = [];
  let isFrozen = false;
  let snapTimeout = null;

  // 1. Muat database 32 pin dari pins.json
  try {
    const response = await fetch("./pins.json");
    pinsData = await response.json();
  } catch (err) {
    console.error("Gagal memuat pins.json:", err);
  }

  // 2. Fungsi memulai sesi kamera dan pemindaian otomatis
  async function startARSession() {
    resetFrozenState();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      stream.getTracks().forEach((track) => track.stop());

      homeScreen.classList.add("hidden");
      permissionScreen.classList.add("hidden");
      arOverlay.classList.remove("hidden");
      scanGuide.classList.remove("hidden");
      scanStatusText.textContent = "Arahkan kamera ke board Arduino Uno";

      const arSystem = sceneEl.systems["mindar-image-system"];
      arSystem.start();
    } catch (error) {
      homeScreen.classList.add("hidden");
      arOverlay.classList.add("hidden");
      permissionScreen.classList.remove("hidden");
    }
  }

  // 3. Saat target terdeteksi, tunggu 250ms agar posisi stabil lalu otomatis jepret
  targetEl.addEventListener("targetFound", () => {
    if (isFrozen) return;
    scanStatusText.textContent = "Board terdeteksi! Mengunci gambar...";

    clearTimeout(snapTimeout);
    snapTimeout = setTimeout(() => {
      if (!isFrozen) {
        captureAndFreezeFrame();
      }
    }, 250);
  });

  targetEl.addEventListener("targetLost", () => {
    if (isFrozen) return;
    clearTimeout(snapTimeout);
    scanStatusText.textContent = "Arahkan kamera ke board Arduino Uno";
  });

  // 4. Tangkap frame kamera & proyeksikan 32 titik pin menjadi tombol HTML diam
  function captureAndFreezeFrame() {
    const video = document.querySelector("video");
    const camera = sceneEl.camera;
    if (!video || !camera) return;

    isFrozen = true;

    // Efek kilat kamera & getar singkat
    if (navigator.vibrate) navigator.vibrate(50);
    flashEffect.classList.remove("hidden");
    flashEffect.style.opacity = "0.85";
    setTimeout(() => {
      flashEffect.style.opacity = "0";
      setTimeout(() => flashEffect.classList.add("hidden"), 350);
    }, 50);

    // Gambar frame video ke canvas sesuai ukuran & crop layar aktual
    const width = window.innerWidth;
    const height = window.innerHeight;
    frozenCanvas.width = width;
    frozenCanvas.height = height;

    const ctx = frozenCanvas.getContext("2d");
    const vRect = video.getBoundingClientRect();
    ctx.drawImage(video, vRect.left, vRect.top, vRect.width, vRect.height);

    // Hitung koordinat layar 2D untuk setiap pin dari posisi 3D target saat ini
    targetEl.object3D.updateMatrixWorld(true);
    frozenPinsLayer.innerHTML = "";

    pinsData.forEach((pin) => {
      const worldPos = new THREE.Vector3(pin.x, pin.y, 0);
      targetEl.object3D.localToWorld(worldPos);
      worldPos.project(camera);

      const screenX = (worldPos.x * 0.5 + 0.5) * width;
      const screenY = (-worldPos.y * 0.5 + 0.5) * height;

      const btnDot = document.createElement("button");
      btnDot.className = "pin-dot";
      btnDot.style.left = `${screenX}px`;
      btnDot.style.top = `${screenY}px`;
      btnDot.style.backgroundColor = pin.warna;
      btnDot.setAttribute("aria-label", pin.nama);

      btnDot.addEventListener("click", () => showPinInfo(pin));
      frozenPinsLayer.appendChild(btnDot);
    });

    // Tampilkan hasil jepretan & hentikan pelacakan kamera latar belakang
    frozenContainer.classList.remove("hidden");
    scanGuide.classList.add("hidden");
    detectedHint.classList.remove("hidden");
    btnRescan.classList.remove("hidden");

    const arSystem = sceneEl.systems["mindar-image-system"];
    arSystem.stop();
  }

  // 5. Reset ke mode kamera live saat Scan Ulang atau Beranda ditekan
  function resetFrozenState() {
    isFrozen = false;
    clearTimeout(snapTimeout);
    frozenContainer.classList.add("hidden");
    frozenPinsLayer.innerHTML = "";
    detectedHint.classList.add("hidden");
    btnRescan.classList.add("hidden");
    pinModal.classList.add("hidden");
  }

  // 6. Tampilkan Pop-up Informasi Pin
  function showPinInfo(pin) {
    document.getElementById("pin-badge").textContent = pin.kategori;
    document.getElementById("pin-badge").style.backgroundColor = pin.warna;
    document.getElementById("pin-title").textContent = pin.nama;
    document.getElementById("pin-function").textContent = pin.fungsi;
    document.getElementById("pin-access").textContent = pin.akses;
    document.getElementById("pin-desc").textContent = pin.deskripsi;
    pinModal.classList.remove("hidden");
  }

  // Event Listener Tombol Navigasi
  btnStart.addEventListener("click", startARSession);
  btnRetryCam.addEventListener("click", startARSession);
  btnRescan.addEventListener("click", startARSession);

  btnGuide.addEventListener("click", () => guideModal.classList.remove("hidden"));
  btnCloseGuide.addEventListener("click", () => guideModal.classList.add("hidden"));
  btnClosePin.addEventListener("click", () => pinModal.classList.add("hidden"));

  btnBackHome.addEventListener("click", () => {
    if (!isFrozen) {
      const arSystem = sceneEl.systems["mindar-image-system"];
      arSystem.stop();
    }
    resetFrozenState();
    arOverlay.classList.add("hidden");
    homeScreen.classList.remove("hidden");
  });
});
