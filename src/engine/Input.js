export class Input {
  constructor(target = window) {
    this.keysDown = new Set();
    this.keysPressed = new Set();

    this._onKeyDown = (event) => {
      const code = event.code;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        event.preventDefault();
      }
      if (!this.keysDown.has(code)) {
        this.keysPressed.add(code);
      }
      this.keysDown.add(code);
    };

    this._onKeyUp = (event) => {
      this.keysDown.delete(event.code);
    };

    this._onBlur = () => {
      this.keysDown.clear();
      this.keysPressed.clear();
    };

    target.addEventListener("keydown", this._onKeyDown);
    target.addEventListener("keyup", this._onKeyUp);
    target.addEventListener("blur", this._onBlur);
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasPressed(code) {
    return this.keysPressed.has(code);
  }

  endFrame() {
    this.keysPressed.clear();
  }
}
