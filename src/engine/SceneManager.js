export class SceneManager {
  constructor() {
    this.scenes = new Map();
    this.currentScene = null;
    this.currentName = null;
  }

  register(name, scene) {
    this.scenes.set(name, scene);
  }

  switchTo(name, payload = null) {
    const nextScene = this.scenes.get(name);
    if (!nextScene) {
      throw new Error(`Scene "${name}" is not registered.`);
    }

    if (this.currentScene && typeof this.currentScene.exit === "function") {
      this.currentScene.exit();
    }

    this.currentScene = nextScene;
    this.currentName = name;

    if (typeof this.currentScene.enter === "function") {
      this.currentScene.enter(payload);
    }
  }

  update(dt) {
    if (this.currentScene && typeof this.currentScene.update === "function") {
      this.currentScene.update(dt);
    }
  }

  render(ctx) {
    if (this.currentScene && typeof this.currentScene.render === "function") {
      this.currentScene.render(ctx);
    }
  }
}
