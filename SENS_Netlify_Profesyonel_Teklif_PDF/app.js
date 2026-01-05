(() => {
  const PRICE_RANGES = [
    { min: 0.25, max: 0.36, price: 2100 }, // 0.25-0.35
    { min: 0.36, max: 0.49, price: 2450 }, // 0.36-0.48
    { min: 0.49, max: 0.64, price: 2600 }, // 0.49-0.63
    { min: 0.64, max: 0.81, price: 3450 }, // 0.64-0.80
    { min: 0.81, max: 1.00, price: 4050 }, // 0.81-0.99...
    { min: 1.00, max: 1.21, price: 4700 }, // 1.00-1.20
    { min: 1.21, max: 1.43, price: 5400 }  // 1.21-1.43 (son satır dahil)
  ];

  const OPTIONS = [
    { key: "bluetooth", label: "Bluetooth", price: 1100 },
    { key: "mercek", label: "3x Mercek", price: 900 },
    { key: "buhar", label: "Buhar Önleyici", price: 500 },
    { key: "ciftRenk", label: "Çift Renk", price: 250 },
    { key: "rgb", label: "RGB Led", price: 700 },
    { key: "abs", label: "ABS", price: 900 },
    { key: "saat", label: "Saat", price: 1000 }
  ];

  const el = (id) => document.getElementById(id);

  const btnRect = el("btnRect");
  const btnRound = el("btnRound");
  const rectFields = el("rectFields");
  const roundFields = el("roundFields");

  const customer = el("customer");
  const wCm = el("wCm");
  const hCm = el("hCm");
  const dCm = el("dCm");

  const kdvRate = el("kdvRate");

  const areaOut = el("areaOut");
  const baseOut = el("baseOut");
  const optOut = el("optOut");
  const totalExOut = el("totalExOut");
  const kdvOut = el("kdvOut");
  const totalIncOut = el("totalIncOut");
  const rangeWarn = el("rangeWarn");
  const summaryBox = el("summary");

  const btnCopy = el("btnCopy");
  const btnPdf = el("btnPdf");

  // invoice nodes
  const inv = el("invoice");
  const invNo = el("invNo");
  const invDate = el("invDate");
  const invCustomer = el("invCustomer");
  const invType = el("invType");
  const invSize = el("invSize");
  const invArea = el("invArea");
  const invKdvRate = el("invKdvRate");
  const invLines = el("invLines");
  const invTotalEx = el("invTotalEx");
  const invKdvAmt = el("invKdvAmt");
  const invTotalInc = el("invTotalInc");

  let shape = "rect"; // rect | round
  const selected = Object.fromEntries(OPTIONS.map(o => [o.key, false]));

  function toNumberTR(v) {
    if (v == null) return NaN;
    const s = String(v).replace(",", ".").trim();
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function formatTL(n) {
    try {
      return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(n);
    } catch {
      return "₺ " + (Math.round(n * 100) / 100).toFixed(2);
    }
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function getKdvRate() {
    const r = toNumberTR(kdvRate.value);
    if (!Number.isFinite(r)) return 0.20;
    return clamp(r, 0, 100) / 100;
  }

  function findBase(area) {
    if (!Number.isFinite(area)) return null;
    for (let i = 0; i < PRICE_RANGES.length; i++) {
      const r = PRICE_RANGES[i];
      const isLast = i === PRICE_RANGES.length - 1;
      const inRange = isLast ? (area >= r.min && area <= r.max) : (area >= r.min && area < r.max);
      if (inRange) return r;
    }
    return null;
  }

  function getArea() {
    if (shape === "rect") {
      const w = toNumberTR(wCm.value);
      const h = toNumberTR(hCm.value);
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return NaN;
      return (w / 100) * (h / 100);
    } else {
      // Yuvarlak: kare gibi => çap x çap (kesin)
      const d = toNumberTR(dCm.value);
      if (!Number.isFinite(d) || d <= 0) return NaN;
      return (d / 100) * (d / 100);
    }
  }

  function getOptionsTotal() {
    return OPTIONS.reduce((sum, o) => sum + (selected[o.key] ? o.price : 0), 0);
  }

  function compute() {
    const area = getArea();
    const base = findBase(area);
    const chosen = OPTIONS.filter(o => selected[o.key]);
    const optTotal = getOptionsTotal();
    const totalEx = base ? (base.price + optTotal) : NaN;
    const rate = getKdvRate();
    const kdv = Number.isFinite(totalEx) ? (totalEx * rate) : NaN;
    const totalInc = Number.isFinite(totalEx) ? (totalEx + kdv) : NaN;
    return { area, base, chosen, optTotal, totalEx, kdv, totalInc, rate };
  }

  function offerNo() {
    const d = new Date();
    const pad = (x) => String(x).padStart(2, "0");
    return `SENS-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  function buildSummary() {
    const { area, base, chosen, optTotal, totalEx, kdv, totalInc, rate } = compute();
    const lines = [];
    const c = customer.value.trim();

    lines.push("SENS SMART MIRROR | TEKLİF ÖZETİ");
    lines.push("--------------------------------");
    lines.push(`Teklif No: ${offerNo()}`);
    lines.push(`Tarih: ${new Date().toLocaleDateString("tr-TR")}`);
    if (c) lines.push(`Müşteri: ${c}`);
    lines.push("");

    lines.push(`Ürün Tipi: ${shape === "rect" ? "Dikdörtgen" : "Yuvarlak"}`);
    lines.push(shape === "rect"
      ? `Ölçü: ${wCm.value || "-"} cm × ${hCm.value || "-"} cm`
      : `Çap: ${dCm.value || "-"} cm`);
    lines.push(`Alan: ${Number.isFinite(area) ? area.toFixed(2) : "-"} m²`);

    lines.push("");
    lines.push("Kalemler:");
    if (base) {
      lines.push(`• Baz Ürün Bedeli: ${formatTL(base.price)}`);
    } else {
      lines.push("• Baz Ürün Bedeli: (Alan aralığı dışında)");
    }

    if (chosen.length) {
      for (const o of chosen) lines.push(`• ${o.label}: ${formatTL(o.price)}`);
      lines.push(`• Opsiyon Toplamı: ${formatTL(optTotal)}`);
    } else {
      lines.push("• Opsiyon: Yok");
    }

    lines.push("");
    lines.push("--------------------------------");
    lines.push(`Ara Toplam (KDV Hariç): ${Number.isFinite(totalEx) ? formatTL(totalEx) : "-"}`);
    lines.push(`KDV (%${Math.round(rate * 100)}): ${Number.isFinite(kdv) ? formatTL(kdv) : "-"}`);
    lines.push(`Genel Toplam (KDV Dahil): ${Number.isFinite(totalInc) ? formatTL(totalInc) : "-"}`);

    return { text: lines.join("\n"), area, base, chosen, optTotal, totalEx, kdv, totalInc, rate };
  }

  function fillInvoice() {
    const { area, base, chosen, totalEx, kdv, totalInc, rate } = buildSummary();

    invNo.textContent = offerNo();
    invDate.textContent = new Date().toLocaleDateString("tr-TR");
    invCustomer.textContent = customer.value.trim() || "—";

    invType.textContent = shape === "rect" ? "Dikdörtgen" : "Yuvarlak";
    invSize.textContent = shape === "rect"
      ? `${wCm.value || "-"} cm × ${hCm.value || "-"} cm`
      : `${dCm.value || "-"} cm`;
    invArea.textContent = Number.isFinite(area) ? `${area.toFixed(2)} m²` : "—";
    invKdvRate.textContent = `%${Math.round(rate * 100)}`;

    // Lines
    invLines.innerHTML = "";
    const addLine = (desc, qty, unit, amount) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${desc}</td>
        <td>${qty}</td>
        <td>${unit}</td>
        <td>${amount}</td>
      `;
      invLines.appendChild(tr);
    };

    if (base) addLine("SENS Smart Mirror (Baz Ürün)", "1", "Adet", formatTL(base.price));
    else addLine("SENS Smart Mirror (Baz Ürün)", "1", "Adet", "—");

    for (const o of chosen) addLine(o.label, "1", "Adet", formatTL(o.price));

    invTotalEx.textContent = Number.isFinite(totalEx) ? formatTL(totalEx) : "—";
    invKdvAmt.textContent = Number.isFinite(kdv) ? formatTL(kdv) : "—";
    invTotalInc.textContent = Number.isFinite(totalInc) ? formatTL(totalInc) : "—";
  }

  function render() {
    const { text, area, base, optTotal, totalEx, kdv, totalInc } = buildSummary();

    areaOut.textContent = Number.isFinite(area) ? (area.toFixed(2) + " m²") : "-";
    baseOut.textContent = base ? formatTL(base.price) : "-";
    optOut.textContent = formatTL(optTotal);

    totalExOut.textContent = Number.isFinite(totalEx) ? formatTL(totalEx) : "-";
    kdvOut.textContent = Number.isFinite(kdv) ? formatTL(kdv) : "-";
    totalIncOut.textContent = Number.isFinite(totalInc) ? formatTL(totalInc) : "-";

    summaryBox.textContent = text;

    const outOfRange = Number.isFinite(area) && !base;
    rangeWarn.classList.toggle("hidden", !outOfRange);

    const ok = !!base && Number.isFinite(totalEx) && Number.isFinite(totalInc);
    btnCopy.disabled = !ok;
    btnPdf.disabled = !ok;
  }

  function setShape(next) {
    shape = next;
    btnRect.classList.toggle("active", shape === "rect");
    btnRound.classList.toggle("active", shape === "round");
    btnRect.setAttribute("aria-selected", shape === "rect" ? "true" : "false");
    btnRound.setAttribute("aria-selected", shape === "round" ? "true" : "false");
    rectFields.classList.toggle("hidden", shape !== "rect");
    roundFields.classList.toggle("hidden", shape !== "round");
    render();
  }

  // options UI
  const optionsWrap = document.getElementById("options");
  for (const o of OPTIONS) {
    const card = document.createElement("div");
    card.className = "optCard";

    const left = document.createElement("div");
    left.className = "optLeft";
    const name = document.createElement("div");
    name.className = "optName";
    name.textContent = o.label;
    const price = document.createElement("div");
    price.className = "optPrice";
    price.textContent = formatTL(o.price);
    left.appendChild(name);
    left.appendChild(price);

    const sw = document.createElement("label");
    sw.className = "switch";
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.addEventListener("change", () => {
      selected[o.key] = chk.checked;
      render();
    });
    const slider = document.createElement("span");
    slider.className = "slider";
    sw.appendChild(chk);
    sw.appendChild(slider);

    card.addEventListener("click", (e) => {
      if (e.target === chk) return;
      chk.checked = !chk.checked;
      selected[o.key] = chk.checked;
      render();
    });

    card.appendChild(left);
    card.appendChild(sw);
    optionsWrap.appendChild(card);
  }

  // events
  btnRect.addEventListener("click", () => setShape("rect"));
  btnRound.addEventListener("click", () => setShape("round"));
  [customer, wCm, hCm, dCm, kdvRate].forEach(inp => inp.addEventListener("input", render));

  btnCopy.addEventListener("click", async () => {
    try {
      const { text } = buildSummary();
      await navigator.clipboard.writeText(text);
      alert("Teklif metni kopyalandı. WhatsApp'a yapıştırabilirsin.");
    } catch {
      alert("Kopyalama izni yok. Tarayıcı izinlerini kontrol et.");
    }
  });

  btnPdf.addEventListener("click", async () => {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF || !window.html2canvas) {
      alert("PDF kütüphaneleri yüklenemedi. İnternet bağlantısını kontrol et.");
      return;
    }

    fillInvoice();
    inv.classList.remove("hidden");

    // küçük bekleme (font/layout)
    await new Promise(r => setTimeout(r, 60));

    const canvas = await window.html2canvas(inv, { scale: 2, backgroundColor: "#fff", useCORS: true });

    inv.classList.add("hidden");

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    const margin = 8;
    const usableW = pageW - margin * 2;
    const usableH = pageH - margin * 2;

    const imgW = usableW;
    const imgH = (canvas.height * imgW) / canvas.width;

    let remaining = imgH;
    let offsetY = 0;

    while (remaining > 0) {
      pdf.addImage(imgData, "PNG", margin, margin - offsetY, imgW, imgH);
      remaining -= usableH;
      offsetY += usableH;
      if (remaining > 0) pdf.addPage();
    }

    pdf.save("SENS_Teklif.pdf");
  });

  setShape("rect");
})();