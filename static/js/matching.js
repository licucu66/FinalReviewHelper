function createShuffledMapping(length) {
  const mapping = Array.from({ length }, (_, index) => index);
  for (let index = mapping.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [mapping[index], mapping[swapIndex]] = [mapping[swapIndex], mapping[index]];
  }
  return mapping;
}

function getCircledNumber(number) {
  const symbols = [
    "",
    "①",
    "②",
    "③",
    "④",
    "⑤",
    "⑥",
    "⑦",
    "⑧",
    "⑨",
    "⑩",
    "⑪",
    "⑫",
    "⑬",
    "⑭",
    "⑮",
    "⑯",
    "⑰",
    "⑱",
    "⑲",
    "⑳",
  ];
  return symbols[number] || `${number}`;
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function createMatchingModule(api, elements, hooks) {
  const state = {
    filters: {
      chapter_id: 0,
      section: "",
      limit: 5,
      mode: "all",
      offset: 0,
    },
    total: 0,
    questions: [],
    mapping: [],
    lastAccuracy: null,
    scored: false,
  };

  function setActionAvailability() {
    const hasQuestions = state.questions.length > 0;
    elements.submitButton.disabled = !hasQuestions || state.scored;
    elements.clearButton.disabled = !hasQuestions;
    elements.nextButton.disabled = !hasQuestions;
  }

  function renderEmptyState(message) {
    elements.title.textContent = "等待开始";
    elements.progress.textContent = "0/0 题";
    elements.board.className = "practice-board empty-state";
    elements.board.textContent = message;
    elements.accuracy.textContent =
      state.lastAccuracy === null ? "正确率：--" : `正确率：${state.lastAccuracy}%`;
    state.questions = [];
    state.mapping = [];
    state.scored = false;
    setActionAvailability();
  }

  function renderBoard() {
    if (!state.questions.length) {
      renderEmptyState("当前筛选条件下没有可练习题目。");
      return;
    }

    const chapterTitle =
      state.questions.length === 1
        ? state.questions[0].chapter_title
        : state.filters.chapter_id === 0
          ? "全部章节"
          : state.questions[0].chapter_title;
    const sectionLabel = state.filters.section || "全部题型";
    const startIndex = state.filters.offset + 1;
    const endIndex = state.filters.offset + state.questions.length;

    elements.title.textContent = `${chapterTitle} · ${sectionLabel}`;
    elements.progress.textContent = `${startIndex}-${endIndex}/${state.total} 题`;
    elements.accuracy.textContent =
      state.lastAccuracy === null ? "正确率：--" : `正确率：${state.lastAccuracy}%`;
    elements.board.className = "practice-board";

    const leftColumn = state.questions
      .map(
        (question, index) => `
          <div class="term-row" data-row-index="${index}">
            <span class="term-index">${index + 1}.</span>
            <div>
              <div class="term-label">${escapeHtml(question.term)}</div>
              <div class="badge section-badge">${escapeHtml(question.section || "未分类")}</div>
            </div>
            <input
              class="term-input"
              type="number"
              min="1"
              max="${state.questions.length}"
              data-input-index="${index}"
              placeholder="序号"
            />
            <div class="answer-chip" data-chip-index="${index}"></div>
          </div>
        `
      )
      .join("");

    const rightColumn = state.mapping
      .map((questionIndex, mappingIndex) => {
        const question = state.questions[questionIndex];
        return `
          <div class="definition-row">
            <span class="definition-index">${getCircledNumber(mappingIndex + 1)}</span>
            <div class="definition-text">${escapeHtml(question.definition)}</div>
          </div>
        `;
      })
      .join("");

    elements.board.innerHTML = `
      <div class="practice-column">
        <h3>左列术语</h3>
        ${leftColumn}
      </div>
      <div class="practice-column">
        <h3>右列定义</h3>
        ${rightColumn}
      </div>
    `;
    setActionAvailability();
  }

  function getAnswerPayload() {
    return state.questions.map((question, index) => {
      const input = elements.board.querySelector(`[data-input-index="${index}"]`);
      const parsedValue = Number.parseInt(input?.value || "-1", 10);
      return {
        question_id: question.id,
        user_answer: Number.isNaN(parsedValue) ? -1 : parsedValue,
      };
    });
  }

  function applyResults(results) {
    results.forEach((result, index) => {
      const row = elements.board.querySelector(`[data-row-index="${index}"]`);
      const input = elements.board.querySelector(`[data-input-index="${index}"]`);
      const chip = elements.board.querySelector(`[data-chip-index="${index}"]`);
      if (!row || !input || !chip) {
        return;
      }

      input.disabled = true;
      row.classList.remove("correct", "incorrect");
      input.classList.remove("correct", "incorrect");
      if (result.correct) {
        row.classList.add("correct");
        input.classList.add("correct");
        chip.textContent = "回答正确";
      } else {
        row.classList.add("incorrect");
        input.classList.add("incorrect");
        chip.textContent = `正确答案：${getCircledNumber(result.correct_index)}`;
      }
    });
  }

  function clearBoardState({ resetInputs }) {
    const rows = elements.board.querySelectorAll(".term-row");
    rows.forEach((row) => row.classList.remove("correct", "incorrect"));
    const inputs = elements.board.querySelectorAll(".term-input");
    inputs.forEach((input) => {
      input.classList.remove("correct", "incorrect");
      if (resetInputs) {
        input.value = "";
      }
      input.disabled = false;
    });
    const chips = elements.board.querySelectorAll(".answer-chip");
    chips.forEach((chip) => {
      chip.textContent = "";
    });
  }

  async function startPractice(event) {
    event?.preventDefault();
    state.filters = {
      chapter_id: Number(elements.chapterSelect.value),
      section: elements.sectionSelect.value,
      limit: Number(elements.limitSelect.value),
      mode: elements.modeSelect.value,
      offset: 0,
    };
    state.lastAccuracy = null;
    await loadQuestions();
  }

  async function loadQuestions() {
    renderEmptyState("正在加载题目...");
    try {
      const payload = await api.fetchQuestions(state.filters);
      state.total = payload.total;
      state.questions = payload.questions;
      state.mapping = createShuffledMapping(payload.questions.length);
      state.scored = false;
      renderBoard();
    } catch (error) {
      renderEmptyState(error.message);
    }
  }

  async function submitCurrentAnswers() {
    if (!state.questions.length || state.scored) {
      return;
    }

    try {
      const payload = await api.submitAnswers({
        answers: getAnswerPayload(),
        mapping: state.mapping,
      });
      state.lastAccuracy = payload.accuracy;
      state.scored = true;
      applyResults(payload.results);
      elements.accuracy.textContent = `正确率：${payload.accuracy}%`;
      elements.submitButton.disabled = true;
      await hooks.onStatsMutated();
    } catch (error) {
      window.alert(error.message);
    }
  }

  function clearCurrentAnswers() {
    if (!state.questions.length) {
      return;
    }
    clearBoardState({ resetInputs: true });
    if (state.scored) {
      window.alert("本组题目已计分，已仅重置界面显示；如需新一轮作答，请点击“下一组”或重新开始练习。");
    }
  }

  async function nextBatch() {
    if (!state.questions.length) {
      return;
    }
    if (state.filters.limit === 0 || state.filters.offset + state.questions.length >= state.total) {
      window.alert("已经是最后一组题目。");
      return;
    }
    state.filters.offset += state.filters.limit;
    state.lastAccuracy = null;
    await loadQuestions();
  }

  function refreshMetadata(metadata) {
    const chapterOptions = metadata.chapters
      .map(
        (chapter) =>
          `<option value="${chapter.id}">${escapeHtml(chapter.title)}（${chapter.question_count}）</option>`
      )
      .join("");
    elements.chapterSelect.innerHTML = `<option value="0">全部章节</option>${chapterOptions}`;

    const sectionOptions = metadata.sections
      .map((section) => `<option value="${escapeHtml(section)}">${escapeHtml(section)}</option>`)
      .join("");
    elements.sectionSelect.innerHTML = `<option value="">全部题型</option>${sectionOptions}`;
  }

  function bindEvents() {
    elements.filterForm.addEventListener("submit", startPractice);
    elements.submitButton.addEventListener("click", submitCurrentAnswers);
    elements.clearButton.addEventListener("click", clearCurrentAnswers);
    elements.nextButton.addEventListener("click", nextBatch);
  }

  return {
    bindEvents,
    refreshMetadata,
    resetAfterImport: () => renderEmptyState("题库已更新，请重新点击“开始练习”获取新题目。"),
    startPractice,
  };
}
