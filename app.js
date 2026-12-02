document.addEventListener("DOMContentLoaded", async () => {
  const sceneEl = document.getElementById("ar-scene");
  const targetEl = document.getElementById("arduino-target");
  const pinsContainer = document.getElementById("pins-container");

  // Elemen UI
  const homeScreen = document.getElementById("home-screen");
  const permissionScreen = document.getElementById("permission-screen");
  const guideModal = document.getElementById("guide-modal");
  const arOverlay = document.getElementById("ar-overlay");
  const scanGuide = document.getElementById("scan-guide");
  const detectedHint = document.getElementById("detected-hint");
  const pinModal = document.getElementById("pin-modal");

  // Tombol
  const btnStart = document.getElementById("btn-start");
  const btnGuide = document.getElementById("btn-guide");
  const btnCloseGuide = document.getElementById("btn-close-guide");
  const btnRetryCam = document.getElementById("btn-retry-cam");
  const btnBackHome = document.getElementById("btn-back-home");
  const btnClosePin = document.getElementById("btn-close-pin");

  // 1. Muat data 32 pin dari pins.json
  try {
    const response = await fetch("./pins.json");
    const pinsData = await response.json();

    pinsData.forEach((pin) => {
      // Titik visual kecil agar berjajar rapi di atas tiap lubang pin
      const marker = document.createElement("a-sphere");
      marker.setAttribute("position", `${pin.x} ${pin.y} 0.015`);
      marker.setAttribute("radius", "0.013");
      marker.setAttribute("color", pin.warna);
      marker.setAttribute(
        "animation",
        "property: scale; to: 1.18 1.18 1.18; dir: alternate; dur: 800; loop: true"
      );

      // Area sentuh transparan agar mudah diketuk dengan jari
      const hitBox = document.createElement("a-sphere");
      hitBox.setAttribute("position", `${pin.x} ${pin.y} 0.022`);
      hitBox.setAttribute("radius", "0.022");
      hitBox.setAttribute("material", "opacity: 0; transparent: true; depthWrite: false;");
      hitBox.setAttribute("class", "clickable");

      hitBox.addEventListener("click", (e) => {
        e.stopPropagation();
        showPinInfo(pin);
      });

      pinsContainer.appendChild(marker);
      pinsContainer.appendChild(hitBox);
    });
  } catch (err) {
    console.error("Gagal memuat pins.json:", err);
  }

  // 2. Fungsi memulai kamera dan MindAR
  async function startARSession() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      stream.getTracks().forEach((track) => track.stop());

      homeScreen.classList.add("hidden");
      permissionScreen.classList.add("hidden");
      arOverlay.classList.remove("hidden");

      const arSystem = sceneEl.systems["mindar-image-system"];
      arSystem.start();
    } catch (error) {
      homeScreen.classList.add("hidden");
      arOverlay.classList.add("hidden");
      permissionScreen.classList.remove("hidden");
    }
  }

  // 3. Event Deteksi Target Arduino Uno
  targetEl.addEventListener("targetFound", () => {
    scanGuide.classList.add("hidden");
    detectedHint.classList.remove("hidden");
  });

  targetEl.addEventListener("targetLost", () => {
    scanGuide.classList.remove("hidden");
    detectedHint.classList.add("hidden");
  });

  // 4. Tampilkan Pop-up Informasi Pin
  function showPinInfo(pin) {
    document.getElementById("pin-badge").textContent = pin.kategori;
    document.getElementById("pin-badge").style.backgroundColor = pin.warna;
    document.getElementById("pin-title").textContent = pin.nama;
    document.getElementById("pin-function").textContent = pin.fungsi;
    document.getElementById("pin-access").textContent = pin.akses;
    document.getElementById("pin-desc").textContent = pin.deskripsi;
    pinModal.classList.remove("hidden");
  }

  // Event Listener Navigasi UI
  btnStart.addEventListener("click", startARSession);
  btnRetryCam.addEventListener("click", startARSession);

  btnGuide.addEventListener("click", () => guideModal.classList.remove("hidden"));
  btnCloseGuide.addEventListener("click", () => guideModal.classList.add("hidden"));
  btnClosePin.addEventListener("click", () => pinModal.classList.add("hidden"));

  btnBackHome.addEventListener("click", () => {
    const arSystem = sceneEl.systems["mindar-image-system"];
    arSystem.stop();
    arOverlay.classList.add("hidden");
    pinModal.classList.add("hidden");
    homeScreen.classList.remove("hidden");
  });
});
