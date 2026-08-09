const STORAGE_KEY = "recall-flashcards-v1";
const THEME_KEY = "recall-theme";

const state = {
  cards: [],
  currentIndex: 0,
  isFlipped: false,
  query: ""
};

const elements = {
  flashcard: document.querySelector("#flashcard"),
  question: document.querySelector("#questionText"), answer: document.querySelector("#answerText"),
  frontTag: document.querySelector("#frontTag"), backTag: document.querySelector("#backTag"),
  previous: document.querySelector("#previousButton"), next: document.querySelector("#nextButton"),
  flip: document.querySelector("#flipButton"), progress: document.querySelector("#progress"),
  cardCount: document.querySelector("#cardCount"), emptyStudy: document.querySelector("#emptyStudy"),
  form: document.querySelector("#cardForm"), editingId: document.querySelector("#editingId"),
  questionInput: document.querySelector("#questionInput"), answerInput: document.querySelector("#answerInput"),
  tagInput: document.querySelector("#tagInput"), save: document.querySelector("#saveButton"),
  cancel: document.querySelector("#cancelEditButton"), editorHeading: document.querySelector("#editorHeading"),
  search: document.querySelector("#searchInput"), deckList: document.querySelector("#deckList"), template: document.querySelector("#cardListItemTemplate"),
  theme: document.querySelector("#themeButton")
};

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function makeId() { return `${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function loadCards() {
  try { state.cards = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { state.cards = []; }
}
function saveCards() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cards)); }
function currentCard() { return state.cards[state.currentIndex]; }
function setTag(element, tag) { element.textContent = tag || ""; element.hidden = !tag; }

function renderStudyCard() {
  const card = currentCard();
  const hasCards = Boolean(card);
  elements.flashcard.hidden = !hasCards;
  elements.emptyStudy.hidden = hasCards;
  elements.flip.hidden = !hasCards;
  elements.previous.disabled = !hasCards || state.currentIndex === 0;
  elements.next.disabled = !hasCards || state.currentIndex === state.cards.length - 1;
  elements.previous.hidden = !hasCards;
  elements.next.hidden = !hasCards;
  elements.cardCount.textContent = `${state.cards.length} ${state.cards.length === 1 ? "card" : "cards"}`;
  elements.progress.textContent = hasCards ? `${state.currentIndex + 1} of ${state.cards.length}` : "No cards yet";
  if (!card) return;
  elements.question.textContent = card.question;
  elements.answer.textContent = card.answer;
  setTag(elements.frontTag, card.tag);
  setTag(elements.backTag, card.tag);
  elements.flashcard.classList.toggle("is-flipped", state.isFlipped);
  elements.flip.innerHTML = state.isFlipped ? '<i data-lucide="rotate-3d"></i> Show question' : '<i data-lucide="rotate-3d"></i> Show answer';
  refreshIcons();
}

function renderDeckList() {
  const query = state.query.trim().toLowerCase();
  const visibleCards = state.cards.filter(card => [card.question, card.answer, card.tag].some(value => value.toLowerCase().includes(query)));
  elements.deckList.innerHTML = "";
  if (!visibleCards.length) {
    elements.deckList.innerHTML = `<p class="empty-list">${state.cards.length ? "No cards match your search." : "Your saved flashcards will appear here."}</p>`;
    return;
  }
  visibleCards.forEach(card => {
    const item = elements.template.content.cloneNode(true);
    item.querySelector(".deck-item-question").textContent = card.question;
    item.querySelector(".deck-item-answer").textContent = card.answer;
    const tag = item.querySelector(".deck-item-tag"); setTag(tag, card.tag);
    item.querySelector(".deck-item-main").addEventListener("click", () => {
      state.currentIndex = state.cards.findIndex(saved => saved.id === card.id); state.isFlipped = false; renderStudyCard(); document.querySelector("#study").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    item.querySelector(".edit-card").addEventListener("click", () => startEdit(card));
    item.querySelector(".delete-card").addEventListener("click", () => deleteCard(card.id));
    elements.deckList.append(item);
  });
  refreshIcons();
}

function render() { renderStudyCard(); renderDeckList(); }
function toggleCard() { if (!currentCard()) return; state.isFlipped = !state.isFlipped; renderStudyCard(); }
function moveCard(step) { state.currentIndex += step; state.isFlipped = false; renderStudyCard(); }

function resetForm() {
  elements.form.reset(); elements.editingId.value = ""; elements.editorHeading.textContent = "Add a flashcard";
  elements.save.innerHTML = '<i data-lucide="plus"></i> Add card'; elements.cancel.hidden = true; refreshIcons();
}
function startEdit(card) {
  elements.editingId.value = card.id; elements.questionInput.value = card.question; elements.answerInput.value = card.answer; elements.tagInput.value = card.tag || "";
  elements.editorHeading.textContent = "Edit flashcard"; elements.save.innerHTML = '<i data-lucide="save"></i> Save changes'; elements.cancel.hidden = false; refreshIcons();
  elements.questionInput.focus(); document.querySelector(".editor-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}
function deleteCard(id) {
  const card = state.cards.find(saved => saved.id === id);
  if (!card || !window.confirm(`Delete the card "${card.question}"?`)) return;
  const removedIndex = state.cards.findIndex(saved => saved.id === id);
  state.cards.splice(removedIndex, 1);
  if (state.currentIndex > removedIndex || state.currentIndex >= state.cards.length) state.currentIndex = Math.max(0, state.currentIndex - 1);
  state.isFlipped = false; saveCards();
  if (elements.editingId.value === id) resetForm(); render();
}
function saveForm(event) {
  event.preventDefault();
  const question = elements.questionInput.value.trim(); const answer = elements.answerInput.value.trim(); const tag = elements.tagInput.value.trim();
  if (!question || !answer) return;
  if (elements.editingId.value) {
    const index = state.cards.findIndex(card => card.id === elements.editingId.value);
    if (index >= 0) state.cards[index] = { ...state.cards[index], question, answer, tag };
  } else {
    state.cards.push({ id: makeId(), question, answer, tag }); state.currentIndex = state.cards.length - 1; state.isFlipped = false;
  }
  saveCards(); resetForm(); render();
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme; elements.theme.innerHTML = theme === "dark" ? '<i data-lucide="sun"></i>' : '<i data-lucide="moon"></i>'; refreshIcons();
}

elements.flashcard.addEventListener("click", toggleCard);
elements.flashcard.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleCard(); } });
elements.flip.addEventListener("click", toggleCard); elements.previous.addEventListener("click", () => moveCard(-1)); elements.next.addEventListener("click", () => moveCard(1));
elements.form.addEventListener("submit", saveForm); elements.cancel.addEventListener("click", resetForm);
elements.search.addEventListener("input", event => { state.query = event.target.value; renderDeckList(); });
elements.theme.addEventListener("click", () => { const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; localStorage.setItem(THEME_KEY, theme); applyTheme(theme); });
document.addEventListener("keydown", event => { if (event.target.matches("input, textarea")) return; if (event.key === "ArrowLeft" && !elements.previous.disabled) moveCard(-1); if (event.key === "ArrowRight" && !elements.next.disabled) moveCard(1); });

loadCards(); applyTheme(localStorage.getItem(THEME_KEY) || "light"); render();
