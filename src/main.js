import { initDoodleJump } from "./doodleJump.js";

const stageEl = document.getElementById("game-container");
const panelEl = document.getElementById("game-panel");
const helpDialog = document.getElementById("help-dialog");
const showHelpBtn = document.getElementById("show-help");
const closeHelpBtn = document.getElementById("close-help");

const gameMeta = {
  title: "Canvas API版ドゥードルジャンプ",
  summary: "Canvas APIを使用した高パフォーマンスな実装。滑らかなアニメーションと効率的な描画処理。",
  controls: "左右矢印キー / A/Dキー",
  instructions: [
    "左右の矢印キーまたはA/Dキーでキャラクターを移動",
    "プラットフォームに着地すると自動的にジャンプ",
    "できるだけ高く登ってスコアを稼ぐ",
    "下に落ちるとゲームオーバー",
    "Canvas APIによる滑らかな描画",
  ],
};

const renderPanel = (meta) => {
  const listItems = meta.instructions.map((line) => `<li>${line}</li>`).join("");
  panelEl.innerHTML = `
    <div class="panel-head">
      <div>
        <p class="panel-kicker">Doodle Jump Canvas</p>
        <h3>${meta.title}</h3>
        <p class="lead">${meta.summary}</p>
      </div>
      <div class="tag-row">
        <span class="pill">Canvas</span>
        <span class="pill pill-muted">2D API</span>
        <span class="pill pill-outline">High Performance</span>
      </div>
    </div>
    <div class="panel-body">
      <div>
        <h4>操作</h4>
        <p>${meta.controls}</p>
        <h4>ルール</h4>
        <ol>${listItems}</ol>
      </div>
      <div class="scoreboard metric-grid"></div>
    </div>
    <div class="history-card">
      <div class="history-header">
        <h4>ゲーム情報</h4>
        <span>ステータス</span>
      </div>
      <ul class="history-list"></ul>
    </div>
    <div class="status-line"></div>
  `;
  return {
    scoreboard: panelEl.querySelector(".scoreboard"),
    statusLine: panelEl.querySelector(".status-line"),
    historyList: panelEl.querySelector(".history-list"),
  };
};

const { scoreboard, statusLine, historyList } = renderPanel(gameMeta);

const setStats = (rows) => {
  scoreboard.innerHTML = rows
    .map(
      (row) => `
        <div class="score-row">
          <span>${row.label}</span>
          <strong>${row.value}</strong>
        </div>`
    )
    .join("");
};

const setStatus = (text) => {
  statusLine.textContent = text;
};

const setHistory = (items) => {
  if (!items.length) {
    historyList.innerHTML = `<li class="history-empty">ゲームを開始してください。</li>`;
    return;
  }
  historyList.innerHTML = items
    .map(
      (item) => `
        <li class="history-item ${item.tone ?? ""}">
          <span>${item.label}</span>
          <strong>${item.value}</strong>
        </li>`
    )
    .join("");
};

initDoodleJump({
  stage: stageEl,
  setStats,
  setStatus,
  setHistory,
});

showHelpBtn?.addEventListener("click", () => {
  if (typeof helpDialog?.showModal === "function") {
    helpDialog.showModal();
  }
});

closeHelpBtn?.addEventListener("click", () => helpDialog?.close());

