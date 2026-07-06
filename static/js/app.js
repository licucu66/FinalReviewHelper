import * as api from "./api.js";
import { createBrowseModule } from "./browse.js";
import { createMatchingModule } from "./matching.js";
import { createStatsModule } from "./stats.js";


const elements = {
  tabButtons: document.querySelectorAll(".tab-button"),
  tabPanels: document.querySelectorAll(".tab-panel"),
  globalStatusText: document.querySelector("#globalStatusText"),
  importForm: document.querySelector("#importForm"),
  fileInput: document.querySelector("#fileInput"),
  dropzone: document.querySelector("#dropzone"),
  importStatus: document.querySelector("#importStatus"),
  importSummary: document.querySelector("#importSummary"),
  chapterSelect: document.querySelector("#chapterSelect"),
  sectionSelect: document.querySelector("#sectionSelect"),
  limitSelect: document.querySelector("#limitSelect"),
  modeSelect: document.querySelector("#modeSelect"),
  practiceFilters: document.querySelector("#practiceFilters"),
  practiceTitle: document.querySelector("#practiceTitle"),
  practiceProgress: document.querySelector("#practiceProgress"),
  practiceAccuracy: document.querySelector("#practiceAccuracy"),
  practiceBoard: document.querySelector("#practiceBoard"),
  submitPracticeButton: document.querySelector("#submitPracticeButton"),
  clearPracticeButton: document.querySelector("#clearPracticeButton"),
  nextPracticeButton: document.querySelector("#nextPracticeButton"),
  statsSummary: document.querySelector("#statsSummary"),
  chapterStats: document.querySelector("#chapterStats"),
  wrongQuestionsTable: document.querySelector("#wrongQuestionsTable"),
  searchInput: document.querySelector("#searchInput"),
  browseResults: document.querySelector("#browseResults"),
};

const matchingModule = createMatchingModule(
  api,
  {
    filterForm: elements.practiceFilters,
    chapterSelect: elements.chapterSelect,
    sectionSelect: elements.sectionSelect,
    limitSelect: elements.limitSelect,
    modeSelect: elements.modeSelect,
    title: elements.practiceTitle,
    progress: elements.practiceProgress,
    accuracy: elements.practiceAccuracy,
    board: elements.practiceBoard,
    submitButton: elements.submitPracticeButton,
    clearButton: elements.clearPracticeButton,
    nextButton: elements.nextPracticeButton,
  },
  {
    onStatsMutated: async () => {
      await Promise.all([statsModule.refresh(), browseModule.refresh(elements.searchInput.value.trim())]);
    },
  }
);

const statsModule = createStatsModule(api, {
  summary: elements.statsSummary,
  chapterStats: elements.chapterStats,
  table: elements.wrongQuestionsTable,
});

const browseModule = createBrowseModule(api, {
  searchInput: elements.searchInput,
  results: elements.browseResults,
});

function renderImportSummary(payload) {
  const chapterItems = payload.chapters
    .map((chapter) => `<li>${chapter.title}：${chapter.count} 题</li>`)
    .join("");

  elements.importSummary.className = "";
  elements.importSummary.innerHTML = `
    <div class="summary-grid">
      <div class="summary-item">
        <span>章节数</span>
        <strong>${payload.chapters_count}</strong>
      </div>
      <div class="summary-item">
        <span>题目总数</span>
        <strong>${payload.questions_count}</strong>
      </div>
    </div>
    <ol class="chapter-list">${chapterItems}</ol>
  `;
  elements.globalStatusText.textContent = `已导入 ${payload.questions_count} 题`;
}

async function refreshMetadata() {
  try {
    const metadata = await api.fetchChapters();
    matchingModule.refreshMetadata(metadata);
    const total = metadata.chapters.reduce(
      (sum, chapter) => sum + chapter.question_count,
      0
    );
    elements.globalStatusText.textContent =
      total > 0 ? `当前题库共 ${total} 题` : "尚未导入题库";
    return metadata;
  } catch (error) {
    elements.globalStatusText.textContent = error.message;
    return null;
  }
}

function switchTab(tabName) {
  elements.tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabName);
  });
  elements.tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === tabName);
  });

  if (tabName === "stats") {
    statsModule.refresh();
  }
  if (tabName === "browse") {
    browseModule.refresh(elements.searchInput.value.trim());
  }
}

function bindTabs() {
  elements.tabButtons.forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });
}

function bindDropzone() {
  ["dragenter", "dragover"].forEach((eventName) => {
    elements.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropzone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    elements.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropzone.classList.remove("dragover");
    });
  });

  elements.dropzone.addEventListener("drop", (event) => {
    const files = event.dataTransfer?.files;
    if (files?.length) {
      elements.fileInput.files = files;
    }
  });
}

async function handleImport(event) {
  event.preventDefault();
  const [file] = elements.fileInput.files || [];
  if (!file) {
    window.alert("请先选择 `.docx` 文件。");
    return;
  }

  try {
    elements.importStatus.textContent = "正在导入并解析...";
    const payload = await api.importQuestionBank(file);
    renderImportSummary(payload);
    await refreshMetadata();
    await Promise.all([statsModule.refresh(), browseModule.refresh(), matchingModule.resetAfterImport()]);
    elements.importStatus.textContent = "导入完成。";
  } catch (error) {
    elements.importStatus.textContent = error.message;
    window.alert(error.message);
  }
}

async function bootstrap() {
  bindTabs();
  bindDropzone();
  browseModule.bindEvents();
  matchingModule.bindEvents();
  elements.importForm.addEventListener("submit", handleImport);

  const metadata = await refreshMetadata();
  if (metadata && metadata.chapters.length > 0) {
    const allQuestions = await api.searchQuestions("");
    renderImportSummary({
      chapters_count: metadata.chapters.length,
      questions_count: metadata.chapters.reduce(
        (sum, chapter) => sum + chapter.question_count,
        0
      ),
      chapters: metadata.chapters.map((chapter) => ({
        title: chapter.title,
        count: chapter.question_count,
      })),
    });
    if (allQuestions.questions.length > 0) {
      statsModule.refresh();
      browseModule.refresh();
    }
  }
}

bootstrap();
