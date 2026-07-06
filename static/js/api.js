async function handleResponse(response) {
  if (!response.ok) {
    let message = "请求失败";
    try {
      const payload = await response.json();
      message = payload.detail || message;
    } catch (error) {
      message = response.statusText || message;
    }
    throw new Error(message);
  }
  return response.json();
}

export async function importQuestionBank(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/import", {
    method: "POST",
    body: formData,
  });

  return handleResponse(response);
}

export async function fetchChapters() {
  const response = await fetch("/api/chapters");
  return handleResponse(response);
}

export async function fetchQuestions(params) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    searchParams.set(key, String(value));
  });
  const response = await fetch(`/api/questions?${searchParams.toString()}`);
  return handleResponse(response);
}

export async function submitAnswers(payload) {
  const response = await fetch("/api/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

export async function fetchStats() {
  const response = await fetch("/api/stats");
  return handleResponse(response);
}

export async function fetchWrongQuestions() {
  const response = await fetch("/api/wrong-questions");
  return handleResponse(response);
}

export async function searchQuestions(keyword) {
  const response = await fetch(`/api/search?q=${encodeURIComponent(keyword)}`);
  return handleResponse(response);
}
