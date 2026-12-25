import { GameMode } from "../engine/GameState.js";

export class OverworldScene {
  constructor({ gameState, input, sceneManager }) {
    this.gameState = gameState;
    this.input = input;
    this.sceneManager = sceneManager;

    this.landmarks = [
      { x: 480, y: 270, radius: 42, label: "Chronograph Sundial", color: "#e2b76c" },
      { x: 200, y: 150, radius: 28, label: "Bass Marimba", color: "#c88a4b" },
      { x: 760, y: 390, radius: 28, label: "Treble Marimba", color: "#9fd3c7" },
    ];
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

      // Keep player inside the courtyard bounds
      const margin = 32;
      player.x = Math.max(margin, Math.min(960 - margin, player.x));
      player.y = Math.max(margin + 28, Math.min(540 - margin, player.y));
    }
  }

  render(ctx) {
    const { width, height } = ctx.canvas;

    // Courtyard floor
    ctx.fillStyle = "#1b222c";
    ctx.fillRect(0, 0, width, height);

    // Subtle stone tile grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    const tileSize = 48;
    for (let x = 0; x <= width; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Courtyard border
    ctx.strokeStyle = "#4c4337";
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, width - 36, height - 36);

    // Landmarks
    for (const lm of this.landmarks) {
      ctx.save();
      ctx.fillStyle = lm.color;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, lm.radius + 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = lm.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, lm.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#d8cfc0";
      ctx.font = "12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lm.label, lm.x, lm.y + lm.radius + 18);
      ctx.restore();
    }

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
    ctx.fillText(`Courtyard  |  Beat ${beat}/4  |  ESC: Pause`, 36, 46);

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
