export class Input {
  constructor(target = window, canvas = null) {
    this.keysDown = new Set();
    this.keysPressed = new Set();
    this.canvas = canvas;
    this.mouse = { x: 0, y: 0, clicked: false };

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
      this.mouse.clicked = false;
    };

    this._onMouseMove = (event) => {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    };

    this._onMouseDown = (event) => {
      if (event.button !== 0) return;
      this._onMouseMove(event);
      this.mouse.clicked = true;
    };

    target.addEventListener("keydown", this._onKeyDown);
    target.addEventListener("keyup", this._onKeyUp);
    target.addEventListener("blur", this._onBlur);

    if (this.canvas) {
      this.canvas.addEventListener("mousemove", this._onMouseMove);
      this.canvas.addEventListener("mousedown", this._onMouseDown);
    }
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasPressed(code) {
    return this.keysPressed.has(code);
  }

  wasClicked() {
    return this.mouse.clicked;
  }

  endFrame() {
    this.keysPressed.clear();
    this.mouse.clicked = false;
  }
}
