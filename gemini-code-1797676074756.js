/**
 * SubmitReady — Production Micro-SaaS Frontend Engine
 * 100% Client-side with localStorage persistence, live PDF export,
 * citation formatter, freemium paywall, and drop-in payment hooks.
 */

// =========================================================================
// 1. LIVE MONETIZATION CONFIGURATION (PASTE YOUR LIVE KEYS HERE)
// =========================================================================
const CONFIG = {
  APP_NAME: "SubmitReady",
  // Replace with your Razorpay Live Key ID (https://dashboard.razorpay.com)
  RAZORPAY_KEY_ID: "", // e.g., "rzp_live_XXXXXXXXXXXXXX"
  RAZORPAY_AMOUNT_PAISE: 4900, // ₹49.00 INR
  // Replace with your Lemon Squeezy or Stripe Payment Link URL
  GLOBAL_PAYMENT_LINK: "", // e.g., "https://yourstore.lemonsqueezy.com/buy/XXXX"
  // Optional: Demo/Promo unlock code you can give to early beta testers
  VALID_PROMO_CODES: ["SUBMIT-PRO-2026", "CAMPUSVIP"],
  // Optional: Drop-in Firebase / Supabase config for future cloud accounts
  CLOUD_STORAGE: {
    ENABLED: false,
    SUPABASE_URL: "",
    SUPABASE_ANON_KEY: ""
  }
};

// =========================================================================
// 2. APPLICATION STATE & STORAGE KEYS
// =========================================================================
const STORAGE_KEYS = {
  CURRENT: "submitready_current_v1",
  DRAFTS: "submitready_drafts_v1",
  PRO_UNLOCKED: "submitready_pro_v1"
};

const defaultData = {
  template: "classic",
  university: "",
  department: "",
  title: "",
  course: "",
  docType: "ASSIGNMENT",
  studentName: "",
  rollNo: "",
  professor: "",
  submitDate: new Date().toISOString().split("T")[0],
  objective: "",
  bodyContent: "",
  codeSnippet: "",
  conclusion: "",
  logoDataUrl: "",
  citationStyle: "APA",
  citations: []
};

let state = loadCurrentState();
let isPro = localStorage.getItem(STORAGE_KEYS.PRO_UNLOCKED) === "true";

// =========================================================================
// 3. DOM ELEMENTS
// =========================================================================
const fields = [
  "university", "department", "title", "course", "docType",
  "studentName", "rollNo", "professor", "submitDate",
  "objective", "bodyContent", "codeSnippet", "conclusion", "citationStyle"
];

const paywallModal = document.getElementById("paywall-modal");
const legalModal = document.getElementById("legal-modal");

// =========================================================================
// 4. INITIALIZATION
// =========================================================================
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year-now").textContent = new Date().getFullYear();

  // Check URL return param from Stripe / Lemon Squeezy checkout redirect
  const params = new URLSearchParams(window.location.search);
  if (params.get("pro_success") === "1") {
    unlockPro("Payment verified! All Pro templates and watermark-free PDFs are unlocked.");
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  bindInputs();
  bindActions();
  syncInputsFromState();
  renderAll();
  renderDrafts();
});

function loadCurrentState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENT);
    return saved ? { ...defaultData, ...JSON.parse(saved) } : { ...defaultData };
  } catch {
    return { ...defaultData };
  }
}

function saveCurrentState() {
  localStorage.setItem(STORAGE_KEYS.CURRENT, JSON.stringify(state));
}

// =========================================================================
// 5. EVENT BINDINGS
// =========================================================================
function bindInputs() {
  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", (e) => {
      state[id] = e.target.value;
      saveCurrentState();
      renderPreview();
      if (id === "citationStyle") {
        renderCitations();
      }
    });
  });

  // Template Buttons
  document.querySelectorAll(".template-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tpl = btn.dataset.template;
      if (tpl !== "classic" && !isPro) {
        openPaywall();
        return;
      }
      state.template = tpl;
      saveCurrentState();
      renderTemplateUI();
    });
  });

  // Logo Upload (Pro)
  document.getElementById("logo-upload").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!isPro) {
      e.target.value = "";
      openPaywall();
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.logoDataUrl = reader.result;
      saveCurrentState();
      renderPreview();
    };
    reader.readAsDataURL(file);
  });
}

function bindActions() {
  // Export PDF (Native Vector Print)
  document.getElementById("download-pdf-btn").addEventListener("click", () => {
    const docTitle = (state.title || "SubmitReady-Assignment").replace(/[^a-zA-Z0-9_-]/g, "_");
    const prevTitle = document.title;
    document.title = docTitle;
    window.print();
    setTimeout(() => { document.title = prevTitle; }, 500);
  });

  // Load Sample Lab Report
  document.getElementById("load-sample-btn").addEventListener("click", () => {
    state = {
      ...defaultData,
      template: isPro ? "ieee" : "classic",
      university: "National Institute of Technology",
      department: "Department of Computer Science & Engineering",
      title: "Empirical Time Complexity Analysis of QuickSort vs. MergeSort",
      course: "CS-301: Design & Analysis of Algorithms",
      docType: "LAB REPORT",
      studentName: "Aarav Sharma",
      rollNo: "24BCS0142",
      professor: "Dr. R. Verma",
      submitDate: new Date().toISOString().split("T")[0],
      objective: "To benchmark and compare the execution time and memory overhead of QuickSort and MergeSort across random, sorted, and reverse-sorted integer arrays.",
      bodyContent: "Both sorting algorithms were implemented in Python 3.12 and tested on input sizes ranging from n = 1,000 to n = 100,000.\n\nQuickSort demonstrated superior average-case cache locality on uniformly random arrays, completing n = 100,000 in roughly 0.14 seconds. However, MergeSort maintained guaranteed O(n log n) performance even on adversarial sorted inputs where naive pivot selection caused QuickSort to degrade.\n\nMemory profiling confirmed that MergeSort allocates O(n) auxiliary space during the merge phase, whereas in-place QuickSort utilizes only O(log n) call-stack space on balanced partitions.",
      codeSnippet: "def partition(arr, low, high):\n    pivot = arr[high]\n    i = low - 1\n    for j in range(low, high):\n        if arr[j] <= pivot:\n            i += 1\n            arr[i], arr[j] = arr[j], arr[i]\n    arr[i + 1], arr[high] = arr[high], arr[i + 1]\n    return i + 1",
      conclusion: "For general-purpose in-memory sorting with randomized pivots, QuickSort offers lower memory overhead. For systems requiring worst-case guarantees and stability, MergeSort remains the preferred choice.",
      citations: [
        { author: "Cormen, T. H.", year: "2022", title: "Introduction to Algorithms (4th ed.)", source: "MIT Press" },
        { author: "Sedgewick, R.", year: "2011", title: "Algorithms (4th ed.)", source: "Addison-Wesley Professional" }
      ]
    };
    saveCurrentState();
    syncInputsFromState();
    renderAll();
  });

  // Save Draft
  document.getElementById("save-draft-btn").addEventListener("click", () => {
    const drafts = JSON.parse(localStorage.getItem(STORAGE_KEYS.DRAFTS) || "[]");
    if (!isPro && drafts.length >= 2) {
      openPaywall();
      return;
    }
    const label = state.title.trim() || `Draft ${drafts.length + 1}`;
    drafts.unshift({ id: Date.now(), label, data: { ...state } });
    localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts.slice(0, 10)));
    renderDrafts();
  });

  // Reset Form
  document.getElementById("reset-form-btn").addEventListener("click", () => {
    if (!confirm("Clear all fields and start a fresh assignment?")) return;
    state = { ...defaultData };
    saveCurrentState();
    syncInputsFromState();
    renderAll();
  });

  // Add Citation
  document.getElementById("add-citation-btn").addEventListener("click", () => {
    const author = document.getElementById("cit-author").value.trim();
    const year = document.getElementById("cit-year").value.trim();
    const title = document.getElementById("cit-title").value.trim();
    const source = document.getElementById("cit-source").value.trim();
    if (!title) return;

    state.citations.push({ author: author || "Unknown", year: year || "n.d.", title, source });
    ["cit-author", "cit-year", "cit-title", "cit-source"].forEach((id) => {
      document.getElementById(id).value = "";
    });
    saveCurrentState();
    renderCitations();
  });

  // Paywall Controls
  document.getElementById("open-paywall-btn").addEventListener("click", openPaywall);
  document.getElementById("close-paywall-btn").addEventListener("click", closePaywall);
  document.getElementById("pay-razorpay-btn").addEventListener("click", startRazorpayCheckout);
  document.getElementById("pay-global-btn").addEventListener("click", startGlobalCheckout);
  document.getElementById("apply-license-btn").addEventListener("click", applyLicenseCode);

  // Legal Modals
  document.querySelectorAll(".legal-btn").forEach((btn) => {
    btn.addEventListener("click", () => openLegalModal(btn.dataset.legal));
  });
  document.getElementById("close-legal-btn").addEventListener("click", () => {
    legalModal.classList.add("hidden");
    legalModal.classList.remove("flex");
  });
}

// =========================================================================
// 6. RENDERING ENGINE
// =========================================================================
function syncInputsFromState() {
  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = state[id] || "";
  });
}

function renderAll() {
  renderProState();
  renderTemplateUI();
  renderPreview();
  renderCitations();
}

function renderProState() {
  const proBadge = document.getElementById("pro-badge");
  const openBtn = document.getElementById("open-paywall-btn");
  const watermarks = document.querySelectorAll(".watermark-footer");

  if (isPro) {
    proBadge.classList.remove("hidden");
    openBtn.classList.add("hidden");
    watermarks.forEach((el) => el.classList.add("hidden"));
  } else {
    proBadge.classList.add("hidden");
    openBtn.classList.remove("hidden");
    watermarks.forEach((el) => el.classList.remove("hidden"));
  }
}

function renderTemplateUI() {
  const page1 = document.getElementById("page-1");
  const page2 = document.getElementById("page-2");
  ["theme-classic", "theme-ieee", "theme-minimal"].forEach((cls) => {
    page1.classList.remove(cls);
    page2.classList.remove(cls);
  });
  page1.classList.add(`theme-${state.template}`);
  page2.classList.add(`theme-${state.template}`);

  document.querySelectorAll(".template-btn").forEach((btn) => {
    const tpl = btn.dataset.template;
    const isActive = tpl === state.template;
    btn.className = `template-btn rounded-lg p-2.5 text-left transition ${
      isActive ? "border-2 border-slate-900 bg-slate-50" : "border border-slate-200 bg-white hover:border-slate-400"
    }`;
    const status = btn.querySelector("div:last-child");
    if (tpl === "classic") {
      status.textContent = "Free";
      status.className = "text-[11px] text-emerald-600 font-semibold";
    } else if (isPro) {
      status.textContent = "Unlocked";
      status.className = "text-[11px] text-emerald-600 font-semibold";
    } else {
      status.textContent = "Locked";
      status.className = "text-[11px] text-amber-600 font-semibold";
    }
  });
}

function renderPreview() {
  const setText = (id, value, fallback) => {
    document.getElementById(id).textContent = (value && value.trim()) ? value : fallback;
  };

  setText("preview-university", state.university, "UNIVERSITY NAME");
  setText("preview-department", state.department, "Department Name");
  setText("preview-docType", state.docType, "ASSIGNMENT");
  setText("preview-title", state.title, "Your Assignment Title Appears Here");
  setText("preview-course", state.course, "Course Code & Subject");
  setText("preview-studentName", state.studentName, "Student Name");
  setText("preview-rollNo", state.rollNo ? `Roll No: ${state.rollNo}` : "", "Roll No: —");
  setText("preview-professor", state.professor, "Professor Name");
  setText("preview-submitDate", state.submitDate ? `Date: ${state.submitDate}` : "", "Date: —");

  setText("preview-header-title", state.title, "Assignment Title");
  setText("preview-header-roll", state.rollNo ? `ID: ${state.rollNo}` : "", "Student ID");
  setText("preview-objective", state.objective, "Your objective or abstract will appear here.");
  setText("preview-bodyContent", state.bodyContent, "Paste your main assignment content in the editor on the left.");
  setText("preview-conclusion", state.conclusion, "Summarize your key takeaway here.");

  // Optional Logo
  const logoEl = document.getElementById("preview-logo");
  if (state.logoDataUrl && isPro) {
    logoEl.src = state.logoDataUrl;
    logoEl.classList.remove("hidden");
  } else {
    logoEl.classList.add("hidden");
  }

  // Optional Code Section
  const codeSec = document.getElementById("sec-code");
  if (state.codeSnippet && state.codeSnippet.trim()) {
    codeSec.classList.remove("hidden");
    document.getElementById("preview-codeSnippet").textContent = state.codeSnippet;
  } else {
    codeSec.classList.add("hidden");
  }

  // Word Count & Reading Time
  const fullText = `${state.objective} ${state.bodyContent} ${state.conclusion}`.trim();
  const words = fullText ? fullText.split(/\s+/).length : 0;
  const mins = Math.max(1, Math.ceil(words / 200));
  document.getElementById("word-stats").textContent = `${words} words • ${mins} min read`;
}

function formatCitation(item, style) {
  if (style === "MLA") {
    return `${item.author}. "${item.title}." ${item.source}, ${item.year}.`;
  }
  if (style === "IEEE") {
    return `${item.author}, "${item.title}," ${item.source}, ${item.year}.`;
  }
  // APA 7th Default
  return `${item.author} (${item.year}). ${item.title}. ${item.source}.`;
}

function renderCitations() {
  const editorList = document.getElementById("citation-editor-list");
  const previewSec = document.getElementById("sec-references");
  const previewList = document.getElementById("preview-references");

  editorList.innerHTML = "";
  previewList.innerHTML = "";

  if (!state.citations.length) {
    previewSec.classList.add("hidden");
    return;
  }

  previewSec.classList.remove("hidden");
  state.citations.forEach((cit, idx) => {
    const formatted = formatCitation(cit, state.citationStyle);

    // Editor list item
    const liEdit = document.createElement("li");
    liEdit.className = "flex items-start justify-between gap-2 rounded bg-slate-50 p-2 border border-slate-200";
    liEdit.innerHTML = `<span>${formatted}</span><button data-idx="${idx}" class="text-rose-600 font-bold hover:text-rose-800">&times;</button>`;
    liEdit.querySelector("button").addEventListener("click", () => {
      state.citations.splice(idx, 1);
      saveCurrentState();
      renderCitations();
    });
    editorList.appendChild(liEdit);

    // PDF preview list item
    const liPrev = document.createElement("li");
    liPrev.textContent = formatted;
    previewList.appendChild(liPrev);
  });
}

function renderDrafts() {
  const drafts = JSON.parse(localStorage.getItem(STORAGE_KEYS.DRAFTS) || "[]");
  const panel = document.getElementById("