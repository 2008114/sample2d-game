import { GameMode, RoomFriction } from "../engine/GameState.js";
import { TidepoolCove } from "../world/TidepoolCove.js";
import { Player } from "../entities/Player.js";
import { Hud } from "../ui/Hud.js";

export class OverworldScene {
  constructor({ gameState, input, sceneManager }) {
    this.gameState = gameState;
    this.input = input;
    this.sceneManager = sceneManager;
    this.level = 1;
    this.cove = new TidepoolCove(960, 540);
    this.hud = new Hud();
    this.levelComplete = false;
    this.finaleFrictionTimer = 0;
    this.player = new Player(this.gameState.player, () => {
      this.gameState.roomFriction =
        this.gameState.roomFriction === RoomFriction.HIGH
          ? RoomFriction.ZERO
          : RoomFriction.HIGH;
      return this.gameState.roomFriction === RoomFriction.ZERO
        ? "ZERO-FRICTION"
        : "HIGH-FRICTION";
    });
  }

  startLevel(levelNumber) {
    this.level = levelNumber;
    this.cove = new TidepoolCove(960, 540);
    this.gameState.resetForNewGame();
    this.levelComplete = false;
    this.finaleFrictionTimer = 0;

    if (levelNumber === 2) {
      this.cove.levelName = "Level 2: High-Pressure Finale";
      this.cove.moonTideEddiesActive = true;
      const [nodeA, nodeB] = this.cove.autoclaveRig.nodes;
      nodeA.pressure = 82;
      nodeB.pressure = 22;
      nodeB.trays.forEach((t) => {
        t.sealed = true;
      });
    }
  }

  enter() {
    this.gameState.setMode(GameMode.PLAYING);
  }

  update(dt) {
    if (this.levelComplete) {
      if (this.level === 1 && (this.input.wasPressed("KeyN") || this.input.wasPressed("Enter"))) {
        this.startLevel(2);
        return;
      }
      if (this.input.wasPressed("KeyR")) {
        this.startLevel(this.level);
        return;
      }
    }

    if (this.input.wasPressed("Escape")) {
      const next =
        this.gameState.mode === GameMode.PLAYING ? GameMode.PAUSED : GameMode.PLAYING;
      this.gameState.setMode(next);
      return;
    }

    if (this.gameState.mode !== GameMode.PLAYING) {
      return;
    }

    if (this.input.wasPressed("KeyF")) {
      this.gameState.roomFriction =
        this.gameState.roomFriction === RoomFriction.HIGH
          ? RoomFriction.ZERO
          : RoomFriction.HIGH;
    }

    if (this.level === 2 && !this.levelComplete) {
      this.finaleFrictionTimer += dt;
      if (this.finaleFrictionTimer >= 10) {
        this.finaleFrictionTimer = 0;
        this.gameState.roomFriction =
          this.gameState.roomFriction === RoomFriction.HIGH
            ? RoomFriction.ZERO
            : RoomFriction.HIGH;
      }
    }

    this.gameState.elapsedTime += dt;
    this.gameState.chronographBeat = (this.gameState.elapsedTime * 1.2) % 4;

    this.cove.update(dt, this.gameState.roomFriction);
    const surface = this.cove.getSurfaceAt(
      this.gameState.player.x,
      this.gameState.player.y
    );
    this.player.update(
      dt,
      this.input,
      this.cove.autoclaveStations,
      this.gameState.roomFriction,
      surface
    );
    this.cove.resolveCollisions(this.gameState.player);

    if (
      !this.levelComplete &&
      this.cove.autoclaveRig.isAllSealedTraysSterilized() &&
      this.cove.autoclaveRig.areAllNodesSafe()
    ) {
      this.levelComplete = true;
    }
  }

  render(ctx) {
    const { width, height } = ctx.canvas;

    // Sheltered cove tidepool environment
    this.cove.render(ctx, this.gameState.elapsedTime, this.gameState.roomFriction);

    // Player
    this.player.render(ctx);

    // HUD
    this.hud.render(ctx, { gameState: this.gameState, cove: this.cove });

    if (this.levelComplete) {
      ctx.fillStyle = "rgba(10, 14, 18, 0.72)";
      ctx.fillRect(260, 190, 440, 130);
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.strokeRect(260, 190, 440, 130);

      ctx.fillStyle = "#6ee7b7";
      ctx.font = "bold 26px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(`LEVEL ${this.level} COMPLETE`, width / 2, 236);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "14px 'Segoe UI', sans-serif";
      ctx.fillText("All sealed trays sterilized at safe pressure!", width / 2, 266);

      ctx.fillStyle = "#9fd3c7";
      ctx.font = "13px 'Segoe UI', sans-serif";
      ctx.fillText(
        this.level === 1
          ? "Press N / Enter for High-Pressure Finale  ·  R to Replay"
          : "Press R to Replay High-Pressure Finale",
        width / 2,
        296
      );
    }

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
