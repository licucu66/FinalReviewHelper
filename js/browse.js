/* ========== 浏览搜索 ========== */

const Browse = {
  init() {
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', () => this.render(searchInput.value));
  },

  render(query) {
    query = (query || '').trim();
    const chapters = QuizStorage.getChapters();
    const allQuestions = QuizStorage.getQuestions();

    if (chapters.length === 0) {
      document.getElementById('browseContainer').innerHTML =
        '<p class="empty-state">尚未导入题库</p>';
      return;
    }

    const results = query ? QuizStorage.searchQuestions(query) : allQuestions;
    const resultMap = {};
    results.forEach((q) => {
      const chId = q.chapterId;
      if (!resultMap[chId]) resultMap[chId] = [];
      resultMap[chId].push(q);
    });

    if (query && results.length === 0) {
      document.getElementById('browseContainer').innerHTML =
        '<p class="empty-state">未找到匹配 "' + browse_escape(query) + '" 的题目</p>';
      return;
    }

    document.getElementById('browseContainer').innerHTML = chapters
      .map((ch) => {
        const qs = resultMap[ch.id];
        if (!qs || qs.length === 0) return '';
        return (
          '<details class="browse-chapter" ' + (query ? 'open' : '') + '>' +
          '  <summary>' +
          '    <span class="browse-chapter-title">' + browse_escape(ch.title) + '</span>' +
          '    <span class="browse-chapter-count">' + qs.length + ' 题</span>' +
          '  </summary>' +
          '  <div class="browse-questions">' +
          qs
            .map(
              (q) =>
                '<div class="browse-item">' +
                '  <div class="browse-term">' + browse_escape(q.term) + '</div>' +
                '  <div class="browse-def">' + browse_escape(q.definition) + '</div>' +
                '</div>'
            )
            .join('') +
          '  </div>' +
          '</details>'
        );
      })
      .join('');
  },
};

function browse_escape(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}
