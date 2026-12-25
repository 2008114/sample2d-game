import { GameMode } from "../engine/GameState.js";

export class TitleScene {
  constructor({ gameState, input, sceneManager }) {
    this.gameState = gameState;
    this.input = input;
    this.sceneManager = sceneManager;
    this.time = 0;
  }

  enter() {
    this.gameState.setMode(GameMode.TITLE);
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
    if (this.input.wasPressed("Enter") || this.input.wasPressed("Space")) {
      this.gameState.resetForNewGame();
      this.sceneManager.switchTo("overworld");
    }
  }

  render(ctx) {
    const { width, height } = ctx.canvas;

    // Deep twilight background
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, "#121520");
    grad.addColorStop(1, "#1e1a24");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Decorative chronograph rings
    const cx = width / 2;
    const cy = height / 2 - 40;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(226, 183, 108, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(this.time * 0.25);
    ctx.strokeStyle = "rgba(226, 183, 108, 0.45)";
    ctx.setLineDash([10, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Marimba bar motif
    const barCount = 7;
    const startX = cx - ((barCount - 1) * 26) / 2;
    for (let i = 0; i < barCount; i++) {
      const barH = 44 - i * 3;
      const pulse = Math.sin(this.time * 3 + i * 0.6) * 2;
      ctx.fillStyle = i % 2 === 0 ? "#c88a4b" : "#e2b76c";
      ctx.fillRect(startX + i * 26 - 8, cy - barH / 2 + pulse, 16, barH);
    }

    // Title text
    ctx.fillStyle = "#f5ebd6";
    ctx.textAlign = "center";
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText("MARIMBA CHRONOGRAPH", cx, cy + 125);

    ctx.fillStyle = "#b7a990";
    ctx.font = "16px 'Segoe UI', sans-serif";
    ctx.fillText("A 2D Time & Resonance Adventure", cx, cy + 158);

    // Blinking start prompt
    const alpha = 0.45 + 0.55 * Math.abs(Math.sin(this.time * 2.5));
    ctx.fillStyle = `rgba(226, 183, 108, ${alpha.toFixed(2)})`;
    ctx.font = "bold 18px 'Segoe UI', sans-serif";
    ctx.fillText("Press ENTER or SPACE to Begin", cx, height - 68);
  }
}
