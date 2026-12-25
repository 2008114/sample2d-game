import { GameState } from "./engine/GameState.js";
import { Input } from "./engine/Input.js";
import { SceneManager } from "./engine/SceneManager.js";
import { TitleScene } from "./scenes/TitleScene.js";
import { OverworldScene } from "./scenes/OverworldScene.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const gameState = new GameState();
const input = new Input(window, canvas);
const sceneManager = new SceneManager();

sceneManager.register("title", new TitleScene({ gameState, input, sceneManager }));
sceneManager.register("overworld", new OverworldScene({ gameState, input, sceneManager }));

sceneManager.switchTo("title");

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  sceneManager.update(dt);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  sceneManager.render(ctx);
  input.endFrame();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
