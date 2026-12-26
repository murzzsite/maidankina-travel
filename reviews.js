const reviewSection = document.querySelector(".travel-reviews[data-review-api]");
const reviewForm = reviewSection.querySelector("form");
const reviewList = reviewSection.querySelector("ul");
const reviewStatus = reviewForm.querySelector('[role="status"]');
const reviewEndpoint = reviewSection.dataset.reviewApi;

async function loadReviews() {
  try {
    const response = await fetch(reviewEndpoint);
    if (!response.ok) return;
    const { reviews } = await response.json();
    for (const review of reviews) {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      const text = document.createElement("p");
      title.textContent = review.name + " · " + review.rating + " из 5";
      text.textContent = review.text;
      item.append(title, text);
      reviewList.append(item);
    }
    reviewList.hidden = reviews.length === 0;
  } catch {
    reviewList.hidden = true;
  }
}

reviewForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = reviewForm.querySelector('[type="submit"]');
  if (!reviewEndpoint) {
    reviewStatus.textContent = "Отправка отзывов пока недоступна.";
    return;
  }
  const fields = new FormData(reviewForm);
  submit.disabled = true;
  reviewStatus.textContent = "Отправляем отзыв…";
  try {
    const response = await fetch(reviewEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: fields.get("name"),
        text: fields.get("text"),
        rating: Number(fields.get("rating")),
        consent: fields.get("consent") === "on",
        website: fields.get("website")
      })
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || "Не удалось отправить.");
    reviewStatus.textContent = "Спасибо! Отзыв отправлен Карине на проверку.";
    reviewForm.reset();
  } catch (error) {
    reviewStatus.textContent = error instanceof TypeError
      ? "Не удалось связаться с сервером. Попробуйте ещё раз."
      : error.message;
  } finally {
    submit.disabled = false;
  }
});

if (reviewEndpoint) {
  reviewForm.querySelector('[type="submit"]').disabled = false;
  loadReviews();
}
