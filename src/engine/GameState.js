export const GameMode = Object.freeze({
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
});

export const RoomFriction = Object.freeze({
  HIGH: "HIGH_FRICTION",
  ZERO: "ZERO_FRICTION",
});

export class GameState {
  constructor() {
    this.mode = GameMode.TITLE;
    this.roomFriction = RoomFriction.HIGH;
    this.elapsedTime = 0;
    this.chronographBeat = 0;
    this.player = {
      x: 480,
      y: 300,
      vx: 0,
      vy: 0,
      width: 28,
      height: 36,
      speed: 210,
      facing: "down",
    };
  }

  setMode(nextMode) {
    this.mode = nextMode;
  }

  resetForNewGame() {
    this.elapsedTime = 0;
    this.chronographBeat = 0;
    this.roomFriction = RoomFriction.HIGH;
    this.player.x = 480;
    this.player.y = 300;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = "down";
    this.mode = GameMode.PLAYING;
  }
}
