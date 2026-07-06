function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function groupByChapter(questions) {
  return questions.reduce((groups, question) => {
    const title = question.chapter_title;
    if (!groups[title]) {
      groups[title] = [];
    }
    groups[title].push(question);
    return groups;
  }, {});
}

export function createBrowseModule(api, elements) {
  function bindAccordion() {
    const buttons = elements.results.querySelectorAll(".browse-toggle");
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        button.closest(".browse-group")?.classList.toggle("open");
      });
    });
  }

  function renderQuestions(questions, keyword) {
    if (!questions.length) {
      elements.results.className = "browse-results empty-state";
      elements.results.textContent = keyword ? "未匹配到相关题目。" : "暂无可浏览题目。";
      return;
    }

    const grouped = groupByChapter(questions);
    const sections = Object.entries(grouped)
      .map(([chapterTitle, chapterQuestions]) => {
        const isOpen = Boolean(keyword);
        const items = chapterQuestions
          .map(
            (question) => `
              <article class="browse-item">
                <h4>${escapeHtml(question.term)}</h4>
                <div class="helper-text">${escapeHtml(question.section || "未分类")}</div>
                <p>${escapeHtml(question.definition)}</p>
              </article>
            `
          )
          .join("");

        return `
          <section class="browse-group ${isOpen ? "open" : ""}">
            <button type="button" class="browse-toggle">
              <strong>${escapeHtml(chapterTitle)}</strong>
              <span>${chapterQuestions.length} 题</span>
            </button>
            <div class="browse-items">${items}</div>
          </section>
        `;
      })
      .join("");

    elements.results.className = "browse-results";
    elements.results.innerHTML = sections;
    bindAccordion();
  }

  async function refresh(keyword = "") {
    try {
      const payload = await api.searchQuestions(keyword);
      renderQuestions(payload.questions, keyword);
    } catch (error) {
      elements.results.className = "browse-results empty-state";
      elements.results.textContent = error.message;
    }
  }

  function bindEvents() {
    let timerId = 0;
    elements.searchInput.addEventListener("input", () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        refresh(elements.searchInput.value.trim());
      }, 180);
    });
  }

  return {
    bindEvents,
    refresh,
  };
}
