/* ===========================================================
   Chuyển đổi MP4/M4A sang MP3 - 100% xử lý trên trình duyệt
   =========================================================== */

(function () {
  "use strict";

  const dropZone = document.getElementById("dropZone");
  const chooseBtn = document.getElementById("chooseBtn");
  const fileInput = document.getElementById("fileInput");
  const fileListSection = document.getElementById("fileListSection");
  const fileList = document.getElementById("fileList");
  const resultSection = document.getElementById("resultSection");
  const resultList = document.getElementById("resultList");
  const downloadAllBtn = document.getElementById("downloadAllBtn");

  // Mỗi mục: { id, originalFile, name, status, progress, mp3Blob, mp3Url }
  const items = [];
  let itemCounter = 0;

  function isLameReady() {
    return typeof lamejs !== "undefined";
  }

  function sanitizeFileName(name) {
    return name.replace(/[\\/:*?"<>|]/g, "_").trim() || "tiet-muc";
  }

  function formatPercent(p) {
    return Math.max(0, Math.min(100, Math.round(p)));
  }

  // ---------- Chọn file / kéo thả ----------

  chooseBtn.addEventListener("click", () => fileInput.click());
  dropZone.addEventListener("click", (e) => {
    if (e.target === chooseBtn) return;
    fileInput.click();
  });

  fileInput.addEventListener("change", (e) => {
    handleFiles(e.target.files);
    fileInput.value = "";
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.style.backgroundColor = "#D1FAE5";
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.style.backgroundColor = "#ECFDF5";
    });
  });

  dropZone.addEventListener("drop", (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length) {
      handleFiles(dt.files);
    }
  });

  function handleFiles(fileListInput) {
    const accepted = Array.from(fileListInput).filter((f) => {
      const lower = f.name.toLowerCase();
      return lower.endsWith(".mp4") || lower.endsWith(".m4a");
    });

    if (accepted.length === 0) {
      alert("Vui lòng chọn file có đuôi .mp4 hoặc .m4a");
      return;
    }

    accepted.forEach((file) => addItem(file));
    fileListSection.classList.remove("hidden");
  }

  // ---------- Hiển thị danh sách & bắt đầu chuyển đổi ----------

  function addItem(file) {
    itemCounter += 1;
    const defaultName = "Tiết mục " + itemCounter + " - " + file.name.replace(/\.[^.]+$/, "");

    const item = {
      id: "item-" + itemCounter + "-" + Date.now(),
      originalFile: file,
      name: defaultName,
      status: "waiting", // waiting | processing | done | error
      progress: 0,
      mp3Blob: null,
      mp3Url: null,
    };
    items.push(item);
    renderFileRow(item);
    convertItem(item);
  }

  function renderFileRow(item) {
    const row = document.createElement("div");
    row.id = "row-" + item.id;
    row.className = "border-2 rounded-2xl p-4 sm:p-5";
    row.style.borderColor = "#E5E7EB";

    row.innerHTML = `
      <label class="block text-base text-gray-500 mb-2">Tên tiết mục:</label>
      <input type="text" data-id="${item.id}" class="name-input w-full text-xl sm:text-2xl font-semibold p-3 rounded-xl border-2 mb-3"
        style="border-color:#D1D5DB;" value="${escapeHtml(item.name)}" />
      <div class="flex items-center justify-between mb-2">
        <span class="text-lg text-gray-500 status-text">Đang chờ xử lý...</span>
        <span class="text-lg font-bold percent-text" style="color:#059669;">0%</span>
      </div>
      <div class="w-full h-5 rounded-full bg-gray-200 overflow-hidden">
        <div class="progress-bar-fill h-full rounded-full" style="width:0%; background-color:#059669;"></div>
      </div>
    `;
    fileList.appendChild(row);

    row.querySelector(".name-input").addEventListener("input", (e) => {
      item.name = e.target.value;
      syncResultName(item);
    });
  }

  function updateFileRow(item) {
    const row = document.getElementById("row-" + item.id);
    if (!row) return;
    const statusText = row.querySelector(".status-text");
    const percentText = row.querySelector(".percent-text");
    const fill = row.querySelector(".progress-bar-fill");

    fill.style.width = formatPercent(item.progress) + "%";
    percentText.textContent = formatPercent(item.progress) + "%";

    if (item.status === "waiting") {
      statusText.textContent = "Đang chờ xử lý...";
    } else if (item.status === "processing") {
      statusText.textContent = "Đang xử lý... " + formatPercent(item.progress) + "%";
      statusText.classList.add("pulse-soft");
    } else if (item.status === "done") {
      statusText.textContent = "✅ Hoàn tất!";
      statusText.classList.remove("pulse-soft");
      fill.style.backgroundColor = "#1D4ED8";
    } else if (item.status === "error") {
      statusText.textContent = "❌ Lỗi: " + (item.errorMessage || "Không thể chuyển đổi file này");
      statusText.classList.remove("pulse-soft");
      statusText.style.color = "#DC2626";
      fill.style.backgroundColor = "#DC2626";
    }
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ---------- Chuyển đổi âm thanh ----------

  async function convertItem(item) {
    item.status = "processing";
    item.progress = 0;
    updateFileRow(item);

    try {
      if (!isLameReady()) {
        throw new Error("Chưa tải được thư viện xử lý âm thanh. Vui lòng kiểm tra kết nối mạng và tải lại trang.");
      }

      const arrayBuffer = await item.originalFile.arrayBuffer();
      item.progress = 10;
      updateFileRow(item);

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
      item.progress = 30;
      updateFileRow(item);

      const mp3Blob = await encodeToMp3(audioBuffer, (p) => {
        item.progress = 30 + p * 0.68; // 30% -> 98%
        updateFileRow(item);
      });

      item.progress = 100;
      item.status = "done";
      item.mp3Blob = mp3Blob;
      item.mp3Url = URL.createObjectURL(mp3Blob);
      updateFileRow(item);

      try {
        await audioCtx.close();
      } catch (_) {
        /* ignore */
      }

      addResultRow(item);
    } catch (err) {
      console.error("Lỗi chuyển đổi:", err);
      item.status = "error";
      item.errorMessage = describeError(err);
      updateFileRow(item);
    }
  }

  function describeError(err) {
    const msg = (err && err.message) || "";
    if (/decode/i.test(msg)) {
      return "Định dạng file không được trình duyệt hỗ trợ giải mã.";
    }
    return msg || "Đã xảy ra lỗi không xác định.";
  }

  function encodeToMp3(audioBuffer, onProgress) {
    return new Promise((resolve, reject) => {
      try {
        const numChannels = Math.min(2, audioBuffer.numberOfChannels);
        const sampleRate = audioBuffer.sampleRate;
        const kbps = 320;

        const encoder = new lamejs.Mp3Encoder(numChannels, sampleRate, kbps);
        const blockSize = 1152;
        const mp3Data = [];

        const left = floatTo16BitPCM(audioBuffer.getChannelData(0));
        const right = numChannels > 1 ? floatTo16BitPCM(audioBuffer.getChannelData(1)) : null;

        const totalBlocks = Math.ceil(left.length / blockSize);

        let i = 0;
        function processChunk() {
          const chunkLimit = 200; // số block xử lý mỗi lượt để không treo UI
          let processed = 0;

          while (i < left.length && processed < chunkLimit) {
            const leftChunk = left.subarray(i, i + blockSize);
            let mp3buf;

            if (right) {
              const rightChunk = right.subarray(i, i + blockSize);
              mp3buf = encoder.encodeBuffer(leftChunk, rightChunk);
            } else {
              mp3buf = encoder.encodeBuffer(leftChunk);
            }

            if (mp3buf.length > 0) {
              mp3Data.push(new Uint8Array(mp3buf));
            }

            i += blockSize;
            processed += 1;
          }

          const blocksDone = Math.min(totalBlocks, Math.ceil(i / blockSize));
          onProgress(blocksDone / totalBlocks);

          if (i < left.length) {
            setTimeout(processChunk, 0);
          } else {
            const finalBuf = encoder.flush();
            if (finalBuf.length > 0) {
              mp3Data.push(new Uint8Array(finalBuf));
            }
            onProgress(1);
            resolve(new Blob(mp3Data, { type: "audio/mpeg" }));
          }
        }

        processChunk();
      } catch (err) {
        reject(err);
      }
    });
  }

  function floatTo16BitPCM(floatSamples) {
    const output = new Int16Array(floatSamples.length);
    for (let i = 0; i < floatSamples.length; i++) {
      let s = Math.max(-1, Math.min(1, floatSamples[i]));
      output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return output;
  }

  // ---------- Kết quả: nghe thử & tải về ----------

  function addResultRow(item) {
    resultSection.classList.remove("hidden");

    const row = document.createElement("div");
    row.id = "result-" + item.id;
    row.className = "border-2 rounded-2xl p-4 sm:p-5";
    row.style.borderColor = "#E5E7EB";

    row.innerHTML = `
      <p class="result-name text-xl sm:text-2xl font-semibold mb-3" style="color:#1D4ED8;">${escapeHtml(item.name)}</p>
      <audio controls class="w-full mb-4" src="${item.mp3Url}"></audio>
      <a href="${item.mp3Url}" download="${sanitizeFileName(item.name)}.mp3"
        class="block text-center w-full px-6 py-4 text-xl font-bold text-white rounded-2xl btn-shadow"
        style="background-color:#059669; min-height:60px; line-height:1.6;">
        ⬇️ TẢI FILE MP3 VỀ MÁY
      </a>
    `;
    resultList.appendChild(row);

    updateDownloadAllVisibility();
  }

  function syncResultName(item) {
    const row = document.getElementById("result-" + item.id);
    if (!row) return;
    const nameEl = row.querySelector(".result-name");
    if (nameEl) nameEl.textContent = item.name;
    const link = row.querySelector("a");
    if (link) link.setAttribute("download", sanitizeFileName(item.name) + ".mp3");
  }

  function updateDownloadAllVisibility() {
    const doneCount = items.filter((it) => it.status === "done").length;
    if (doneCount > 1) {
      downloadAllBtn.classList.remove("hidden");
    }
  }

  downloadAllBtn.addEventListener("click", () => {
    items
      .filter((it) => it.status === "done" && it.mp3Url)
      .forEach((it, idx) => {
        setTimeout(() => {
          const a = document.createElement("a");
          a.href = it.mp3Url;
          a.download = sanitizeFileName(it.name) + ".mp3";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }, idx * 300); // giãn cách để trình duyệt không chặn tải nhiều file cùng lúc
      });
  });
})();
