/* ========== 主逻辑 + Tab 切换 + 导入 ========== */

const App = {
  currentTab: 'import',
  quiz: { offset: 0, limit: 5, mode: 'all', chapterId: 0, section: '' },

  init() {
    this.bindTabs();
    this.bindImport();
    this.bindQuizFilter();
    this.renderImportSummary();
    Matching.init();
    Stats.init();
    Browse.init();
  },

  /* ---------- Tab 切换 ---------- */
  bindTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });
  },

  switchTab(tab) {
    this.currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + tab));

    if (tab === 'stats') Stats.render();
    if (tab === 'browse') Browse.render();
    if (tab === 'quiz') this.populateFilters();
  },

  /* ---------- 导入 ---------- */
  bindImport() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const reimportBtn = document.getElementById('reimportBtn');

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file && file.name.endsWith('.docx')) this.doImport(file);
    });
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) this.doImport(file);
    });
    if (reimportBtn) {
      reimportBtn.addEventListener('click', () => fileInput.click());
    }
  },

  async doImport(file) {
    const statusEl = document.getElementById('importStatus');
    statusEl.innerHTML = '<div class="import-loading">正在解析文件...</div>';

    const { chapters, questions, errors } = await DocxParser.parse(file);

    if (errors.length > 0) {
      statusEl.innerHTML = '<div class="import-error">' + errors.join('<br>') + '</div>';
      if (chapters.length === 0 || questions.length === 0) return;
    }

    const result = QuizStorage.importData(chapters, questions);
    const chapterSummary = result.chapters.map((ch) => {
      const count = result.questions.filter((q) => q.chapterId === ch.id).length;
      return { title: ch.title, count };
    });

    statusEl.innerHTML =
      '<div class="import-success">' +
      '  <div class="import-stats">' +
      '    <span>章节数: <strong>' + result.chapters.length + '</strong></span>' +
      '    <span>题目数: <strong>' + result.questions.length + '</strong></span>' +
      '  </div>' +
      '  <ul class="import-chapter-list">' +
      chapterSummary.map((ch) => '<li>' + ch.title + ' (' + ch.count + '题)</li>').join('') +
      '  </ul>' +
      (errors.length > 0 ? '<div class="import-warnings">⚠ ' + errors.join('<br>') + '</div>' : '') +
      '</div>';

    this.renderImportSummary();
  },

  renderImportSummary() {
    const summaryEl = document.getElementById('importSummary');
    const chapters = QuizStorage.getChapters();
    const questions = QuizStorage.getQuestions();
    if (chapters.length === 0) {
      summaryEl.innerHTML = '<p>尚未导入题库，请上传 .docx 文件。</p>';
      document.getElementById('reimportArea').style.display = 'none';
    } else {
      summaryEl.innerHTML =
        '<p>当前题库: <strong>' + chapters.length + '</strong> 个章节, <strong>' + questions.length + '</strong> 道题</p>';
      document.getElementById('reimportArea').style.display = 'block';
    }
  },

  /* ---------- 练习筛选 ---------- */
  populateFilters() {
    const chapters = QuizStorage.getChapters();
    const sections = QuizStorage.getSections();

    const chSelect = document.getElementById('filterChapter');
    const prevCh = chSelect.value;
    chSelect.innerHTML = '<option value="0">全部章节</option>' +
      chapters.map((ch) => '<option value="' + ch.id + '">' + ch.title + '</option>').join('');
    if (prevCh) chSelect.value = prevCh;

    const secSelect = document.getElementById('filterSection');
    const prevSec = secSelect.value;
    secSelect.innerHTML = '<option value="">全部题型</option>' +
      sections.map((s) => '<option value="' + s + '">' + s + '</option>').join('');
    if (prevSec) secSelect.value = prevSec;
  },

  bindQuizFilter() {
    document.getElementById('btnStartQuiz').addEventListener('click', () => {
      this.quiz.chapterId = parseInt(document.getElementById('filterChapter').value) || 0;
      this.quiz.section = document.getElementById('filterSection').value;
      this.quiz.limit = parseInt(document.querySelector('input[name="quizLimit"]:checked').value);
      this.quiz.mode = document.querySelector('input[name="quizMode"]:checked').value;
      this.quiz.offset = 0;
      Matching.loadQuestions(this.quiz);
    });
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
