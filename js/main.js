const video = document.getElementById("video");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");

// Initialize webcam
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;

    video.addEventListener("loadeddata", () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      processFrames();
    });
  } catch (err) {
    alert("Camera access denied or unavailable.");
    console.error(err);
  }
}

// Translate using MyMemory free API
async function translateText(text) {
  try {
    const response = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=de|en`
    );
    const data = await response.json();
    return data.responseData.translatedText || text;
  } catch (err) {
    console.error("Translation failed:", err);
    return text;
  }
}

// Detect text and overlay translations
async function detectAndTranslate(frame) {
  const { data } = await Tesseract.recognize(frame, "deu", {
    logger: m => console.log(m.status),
  });

  // Clear previous overlays
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 2;

  // Process each word and overlay translation at its position
  for (const word of data.words) {
    const box = word.bbox;
    const germanWord = word.text.trim();

    if (germanWord.length > 0) {
      const translated = await translateText(germanWord);

      // Draw bounding box
      ctx.strokeStyle = "rgba(0, 255, 0, 0.6)";
      ctx.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);

      // Draw translated text
      ctx.font = "16px Arial";
      ctx.fillStyle = "rgba(255, 0, 0, 0.8)";
      ctx.fillText(translated, box.x0, box.y0 - 5);
    }
  }
}

// Capture frame and process continuously
async function processFrames() {
  const offscreenCanvas = document.createElement("canvas");
  const offCtx = offscreenCanvas.getContext("2d");
  offscreenCanvas.width = canvas.width;
  offscreenCanvas.height = canvas.height;

  async function loop() {
    offCtx.drawImage(video, 0, 0, offscreenCanvas.width, offscreenCanvas.height);
    const frame = offscreenCanvas.toDataURL("image/png");

    await detectAndTranslate(frame);

    // Run every few seconds to prevent lag
    setTimeout(loop, 4000);
  }

  loop();
}

startCamera();
