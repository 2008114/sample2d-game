import { GameMode } from "../engine/GameState.js";
import { TidepoolCove } from "../world/TidepoolCove.js";
import { Player } from "../entities/Player.js";

export class OverworldScene {
  constructor({ gameState, input, sceneManager }) {
    this.gameState = gameState;
    this.input = input;
    this.sceneManager = sceneManager;
    this.cove = new TidepoolCove(960, 540);
    this.player = new Player(this.gameState.player);
  }

  enter() {
    this.gameState.setMode(GameMode.PLAYING);
  }

  update(dt) {
    if (this.input.wasPressed("Escape")) {
      const next =
        this.gameState.mode === GameMode.PLAYING ? GameMode.PAUSED : GameMode.PLAYING;
      this.gameState.setMode(next);
      return;
    }

    if (this.gameState.mode !== GameMode.PLAYING) {
      return;
    }

    this.gameState.elapsedTime += dt;
    this.gameState.chronographBeat = (this.gameState.elapsedTime * 1.2) % 4;

    this.cove.update(dt);
    this.player.update(dt, this.input, this.cove.autoclaveStations);
    this.cove.resolveCollisions(this.gameState.player);
  }

  render(ctx) {
    const { width, height } = ctx.canvas;

    // Sheltered cove tidepool environment
    this.cove.render(ctx, this.gameState.elapsedTime);

    // Player
    this.player.render(ctx);

    // Minimal HUD
    ctx.fillStyle = "rgba(13, 15, 20, 0.72)";
    ctx.fillRect(24, 24, 270, 34);
    ctx.fillStyle = "#f5ebd6";
    ctx.font = "14px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    const beat = Math.floor(this.gameState.chronographBeat) + 1;
    ctx.fillText(`Sheltered Cove  |  Beat ${beat}/4  |  ESC: Pause`, 36, 46);

    if (this.gameState.mode === GameMode.PAUSED) {
      ctx.fillStyle = "rgba(10, 12, 16, 0.68)";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#f5ebd6";
      ctx.font = "bold 36px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", width / 2, height / 2 - 10);
      ctx.fillStyle = "#b7a990";
      ctx.font = "16px 'Segoe UI', sans-serif";
      ctx.fillText("Press ESC to Resume", width / 2, height / 2 + 24);
    }
  }
}
