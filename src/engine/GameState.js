export const GameMode = Object.freeze({
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
});

export class GameState {
  constructor() {
    this.mode = GameMode.TITLE;
    this.elapsedTime = 0;
    this.chronographBeat = 0;
    this.player = {
      x: 480,
      y: 300,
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
    this.player.x = 480;
    this.player.y = 300;
    this.player.facing = "down";
    this.mode = GameMode.PLAYING;
  }
}
