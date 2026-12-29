const reviewSection = document.querySelector(".travel-reviews[data-review-api]");
const reviewForm = reviewSection.querySelector("form");
const reviewList = reviewSection.querySelector("ul");
const reviewStatus = reviewForm.querySelector('[role="status"]');
const reviewEndpoint = reviewSection.dataset.reviewApi;

const picker = reviewForm.elements.photo;
const preview = reviewForm.querySelector("#photo-preview");
let selected = null, processing = false, changeNumber = 0;
function resetPhoto() {
  changeNumber++;
  processing = false;
  picker.value = "";
  preview.hidden = true;
  preview.querySelector("img").removeAttribute("src");
  selected = null;
}
preview.querySelector("button").addEventListener("click", () => {
  resetPhoto();
  reviewStatus.textContent = "";
  picker.focus();
});
async function encodePhoto(file) {
  if (file.size > 10 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(file.type))
    throw new Error("Выберите JPG, PNG или WebP до 10 МБ.");
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", {alpha:false});
    for (const limit of [1200, 960, 720, 540, 360]) {
      const ratio = Math.min(1, limit / Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width = Math.max(1,Math.round(image.naturalWidth*ratio));
      canvas.height = Math.max(1,Math.round(image.naturalHeight*ratio));
      context.fillStyle = "#fff";
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(image,0,0,canvas.width,canvas.height);
      const data = canvas.toDataURL("image/jpeg",.82);
      if (data.startsWith("data:image/jpeg;base64,") && data.length <= 260000) return data;
    }
  } finally { URL.revokeObjectURL(url); }
  throw new Error("Попробуйте выбрать другой снимок.");
}
picker.addEventListener("change",async () => {
  const number = ++changeNumber;
  const file = picker.files[0];
  selected = null;
  preview.hidden = true;
  reviewStatus.textContent = "";
  if (!file) return resetPhoto();
  processing = true;
  reviewStatus.textContent = "Готовим снимок…";
  try {
    const data = await encodePhoto(file);
    if (number !== changeNumber) return;
    selected = data;
    preview.querySelector("img").src = data;
    preview.hidden = false;
    reviewStatus.textContent = "";
  } catch (e) {
    if (number !== changeNumber) return;
    resetPhoto();
    reviewStatus.textContent = e.name === "Error" ? e.message : "Не удалось открыть фото. Выберите другой снимок.";
  } finally { if (number === changeNumber) processing = false; }
});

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
      if (review.photoPath && /^\/photo\/[a-f0-9-]{36}$/.test(review.photoPath)) {
        const image = document.createElement("img");
        image.loading = "lazy";
        image.alt = "Фото поездки к отзыву " + review.name;
        image.src = new URL(review.photoPath,reviewEndpoint).href;
        item.append(image);
      }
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
  if (processing || submit.disabled) return;
  const fields = new FormData(reviewForm);
  picker.disabled = true;
  preview.querySelector("button").disabled = true;
  submit.disabled = true;
  reviewStatus.textContent = "Отправляем отзыв…";
  try {
    const response = await fetch(reviewEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        photo: selected,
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
    resetPhoto();
  } catch (error) {
    reviewStatus.textContent = error instanceof TypeError
      ? "Не удалось связаться с сервером. Попробуйте ещё раз."
      : error.message;
  } finally {
    picker.disabled = false;
    preview.querySelector("button").disabled = false;
    submit.disabled = false;
  }
});

if (reviewEndpoint) {
  reviewForm.querySelector('[type="submit"]').disabled = false;
  loadReviews();
}
