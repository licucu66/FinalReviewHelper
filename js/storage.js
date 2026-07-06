/* ========== localStorage 数据管理 ========== */

const STORAGE_KEY = {
  chapters: 'qimo_chapters',
  questions: 'qimo_questions',
  nextId: 'qimo_next_id',
};

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function nextId() {
  const id = (load(STORAGE_KEY.nextId, 0) || 0) + 1;
  save(STORAGE_KEY.nextId, id);
  return id;
}

/* ---------- Chapters ---------- */

function getChapters() {
  return load(STORAGE_KEY.chapters, []);
}

function setChapters(chapters) {
  save(STORAGE_KEY.chapters, chapters);
}

/* ---------- Questions ---------- */

function getQuestions() {
  return load(STORAGE_KEY.questions, []);
}

function setQuestions(questions) {
  save(STORAGE_KEY.questions, questions);
}

function getQuestionsByChapter(chapterId) {
  const all = getQuestions();
  if (chapterId === 0) return all;
  return all.filter((q) => q.chapterId === chapterId);
}

function getQuestionsBySection(section) {
  if (!section) return getQuestions();
  return getQuestions().filter((q) => q.section === section);
}

function getWrongQuestions() {
  return getQuestions().filter((q) => q.wrongCount > 0);
}

function searchQuestions(query) {
  if (!query) return [];
  const q = query.toLowerCase();
  return getQuestions().filter(
    (item) =>
      item.term.toLowerCase().includes(q) ||
      item.definition.toLowerCase().includes(q)
  );
}

function getSections() {
  const sections = new Set();
  getQuestions().forEach((q) => {
    if (q.section) sections.add(q.section);
  });
  return [...sections].sort();
}

/* ---------- Import ---------- */

function importData(chapters, questions) {
  // 清空旧数据
  save(STORAGE_KEY.chapters, []);
  save(STORAGE_KEY.questions, []);
  save(STORAGE_KEY.nextId, 0);

  const chapterMap = {};
  const newChapters = chapters.map((ch, i) => {
    const id = nextId();
    chapterMap[i] = id;
    return { id, title: ch.title, sortOrder: i + 1 };
  });
  setChapters(newChapters);

  const newQuestions = questions.map((q) => ({
    id: nextId(),
    chapterId: chapterMap[q.chapterIndex],
    section: q.section,
    term: q.term,
    definition: q.definition,
    wrongCount: 0,
    lastWrongDate: '',
  }));
  setQuestions(newQuestions);

  return { chapters: newChapters, questions: newQuestions };
}

/* ---------- Stats ---------- */

function getStats() {
  const all = getQuestions();
  const chapters = getChapters();
  const total = all.length;
  const wrongCount = all.filter((q) => q.wrongCount > 0).length;
  const chapterStats = chapters.map((ch) => {
    const chQuestions = all.filter((q) => q.chapterId === ch.id);
    const wrong = chQuestions.filter((q) => q.wrongCount > 0).length;
    return {
      title: ch.title,
      total: chQuestions.length,
      wrong,
      accuracy: chQuestions.length ? Math.round((1 - wrong / chQuestions.length) * 1000) / 10 : 100,
    };
  });
  return {
    totalQuestions: total,
    masteredCount: total - wrongCount,
    wrongQuestionsCount: wrongCount,
    chapterStats,
  };
}

function getWrongQuestionList() {
  const chapters = getChapters();
  const chapterMap = {};
  chapters.forEach((ch) => (chapterMap[ch.id] = ch.title));
  return getWrongQuestions().map((q) => ({
    ...q,
    chapterTitle: chapterMap[q.chapterId] || '',
  }));
}

/* ---------- Submit ---------- */

function submitAnswers(answers, mapping) {
  const all = getQuestions();
  const qMap = {};
  all.forEach((q) => (qMap[q.id] = q));

  const results = answers.map((a) => {
    const q = qMap[a.questionId];
    if (!q) return null;
    const correctIndex = mapping.findIndex((m) => m === a.questionId);
    const isCorrect = a.userAnswer === correctIndex + 1;
    let userAnswerDef = null;
    if (a.userAnswer > 0 && a.userAnswer <= mapping.length) {
      const mappedQuestionId = mapping[a.userAnswer - 1];
      if (mappedQuestionId !== null && qMap[mappedQuestionId]) {
        userAnswerDef = qMap[mappedQuestionId].definition;
      }
    }
    return {
      questionId: a.questionId,
      term: q.term,
      correct: isCorrect,
      correctIndex: correctIndex >= 0 ? correctIndex : null,
      userAnswer: a.userAnswer,
      correctDefinition: q.definition,
      userAnswerDefinition: userAnswerDef,
    };
  }).filter(Boolean);

  // 更新 wrong_count
  const today = new Date().toISOString().slice(0, 10);
  const updated = all.map((q) => {
    const result = results.find((r) => r.questionId === q.id);
    if (!result) return q;
    if (result.correct) {
      return { ...q, wrongCount: 0 };
    } else {
      return {
        ...q,
        wrongCount: (q.wrongCount || 0) + 1,
        lastWrongDate: today,
      };
    }
  });
  setQuestions(updated);

  const correctCount = results.filter((r) => r.correct).length;
  return {
    results,
    correctCount,
    total: results.length,
    accuracy: results.length ? Math.round((correctCount / results.length) * 1000) / 10 : 0,
  };
}

window.QuizStorage = {
  getChapters,
  getQuestions,
  getQuestionsByChapter,
  getQuestionsBySection,
  getWrongQuestions,
  searchQuestions,
  getSections,
  importData,
  getStats,
  getWrongQuestionList,
  submitAnswers,
};
