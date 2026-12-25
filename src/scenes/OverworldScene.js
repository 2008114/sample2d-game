import { GameMode } from "../engine/GameState.js";
import { TidepoolCove } from "../world/TidepoolCove.js";

export class OverworldScene {
  constructor({ gameState, input, sceneManager }) {
    this.gameState = gameState;
    this.input = input;
    this.sceneManager = sceneManager;
    this.cove = new TidepoolCove(960, 540);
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

    const player = this.gameState.player;
    let dx = 0;
    let dy = 0;

    if (this.input.isDown("KeyW") || this.input.isDown("ArrowUp")) dy -= 1;
    if (this.input.isDown("KeyS") || this.input.isDown("ArrowDown")) dy += 1;
    if (this.input.isDown("KeyA") || this.input.isDown("ArrowLeft")) dx -= 1;
    if (this.input.isDown("KeyD") || this.input.isDown("ArrowRight")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      if (Math.abs(dx) > Math.abs(dy)) {
        player.facing = dx > 0 ? "right" : "left";
      } else {
        player.facing = dy > 0 ? "down" : "up";
      }

      player.x += dx * player.speed * dt;
      player.y += dy * player.speed * dt;

      // Keep player inside the sheltered cove bounds
      const margin = 32;
      player.x = Math.max(margin, Math.min(960 - margin, player.x));
      player.y = Math.max(96, Math.min(540 - margin, player.y));

      this.cove.resolveCollisions(player);
    }
  }

  render(ctx) {
    const { width, height } = ctx.canvas;

    // Sheltered cove tidepool environment
    this.cove.render(ctx, this.gameState.elapsedTime);

    // Player
    const p = this.gameState.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, p.height / 2 - 2, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e87a5d";
    ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
    ctx.strokeStyle = "#f5ebd6";
    ctx.lineWidth = 2;
    ctx.strokeRect(-p.width / 2, -p.height / 2, p.width, p.height);
    ctx.restore();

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
