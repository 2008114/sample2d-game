import { RoomFriction } from "../engine/GameState.js";

export class Player {
  constructor(state, onToggleFriction = null) {
    this.state = state;
    this.onToggleFriction = onToggleFriction;
    this.animTime = 0;
    this.isMoving = false;
    this.interactRange = 64;
    this.activePrompt = null;
    this.interactionMessage = "";
    this.interactionTimer = 0;
  }

  update(dt, input, interactables = [], roomFriction = RoomFriction.HIGH, surface = "sand") {
    this.animTime += dt;
    this.surface = surface;

    if (this.interactionTimer > 0) {
      this.interactionTimer = Math.max(0, this.interactionTimer - dt);
      if (this.interactionTimer === 0) {
        this.interactionMessage = "";
      }
    }

    let dx = 0;
    let dy = 0;

    if (input.isDown("KeyW") || input.isDown("ArrowUp")) dy -= 1;
    if (input.isDown("KeyS") || input.isDown("ArrowDown")) dy += 1;
    if (input.isDown("KeyA") || input.isDown("ArrowLeft")) dx -= 1;
    if (input.isDown("KeyD") || input.isDown("ArrowRight")) dx += 1;

    this.isMoving = dx !== 0 || dy !== 0;

    if (this.isMoving) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.state.facing = dx > 0 ? "right" : "left";
      } else {
        this.state.facing = dy > 0 ? "down" : "up";
      }
    }

    const surfaceSpeedMult =
      surface === "pathway" ? 1.2 : surface === "tidepool" ? 0.72 : 1.0;

    if (roomFriction === RoomFriction.ZERO && surface !== "pathway") {
      // Zero-friction: momentum-based gliding
      const accel = 420 * surfaceSpeedMult;
      const maxSpeed = 260 * surfaceSpeedMult;
      this.state.vx += dx * accel * dt;
      this.state.vy += dy * accel * dt;

      const speed = Math.hypot(this.state.vx, this.state.vy);
      if (speed > maxSpeed) {
        this.state.vx = (this.state.vx / speed) * maxSpeed;
        this.state.vy = (this.state.vy / speed) * maxSpeed;
      }

      // Very light drag so player glides
      this.state.vx *= Math.pow(0.92, dt * 60);
      this.state.vy *= Math.pow(0.92, dt * 60);

      this.state.x += this.state.vx * dt;
      this.state.y += this.state.vy * dt;
    } else {
      // High-friction (or high-grip pathway): crisp, immediate stop
      const moveSpeed = this.state.speed * surfaceSpeedMult;
      this.state.vx = dx * moveSpeed;
      this.state.vy = dy * moveSpeed;
      this.state.x += this.state.vx * dt;
      this.state.y += this.state.vy * dt;
    }

    // Keep player inside the sheltered cove bounds
    const margin = 32;
    if (this.state.x < margin) {
      this.state.x = margin;
      if (roomFriction === RoomFriction.ZERO) this.state.vx *= -0.5;
    } else if (this.state.x > 960 - margin) {
      this.state.x = 960 - margin;
      if (roomFriction === RoomFriction.ZERO) this.state.vx *= -0.5;
    }

    if (this.state.y < 96) {
      this.state.y = 96;
      if (roomFriction === RoomFriction.ZERO) this.state.vy *= -0.5;
    } else if (this.state.y > 540 - margin) {
      this.state.y = 540 - margin;
      if (roomFriction === RoomFriction.ZERO) this.state.vy *= -0.5;
    }

    // Find nearest interactable in range or hovered by mouse
    this.activePrompt = this.#findNearestInteractable(interactables);
    const hovered = this.#findHoveredInteractable(interactables, input.mouse);

    // Handle keyboard or mouse interaction input
    if (hovered && input.wasClicked()) {
      const dist = Math.hypot(this.state.x - hovered.x, this.state.y - hovered.y);
      if (dist <= this.interactRange * 1.5) {
        this.#interactWith(hovered);
      } else {
        this.interactionMessage = `Move closer to ${hovered.label}`;
        this.interactionTimer = 1.6;
      }
    } else if (this.activePrompt && (input.wasPressed("KeyE") || input.wasPressed("Space"))) {
      this.#interactWith(this.activePrompt);
    }
  }

  #findNearestInteractable(interactables) {
    let nearest = null;
    let bestDist = this.interactRange;

    for (const item of interactables) {
      const dist = Math.hypot(this.state.x - item.x, this.state.y - item.y);
      if (dist <= bestDist) {
        bestDist = dist;
        nearest = item;
      }
    }

    return nearest;
  }

  #findHoveredInteractable(interactables, mouse) {
    for (const item of interactables) {
      const halfW = (item.width || 40) / 2 + 6;
      const halfH = (item.height || 40) / 2 + 6;
      if (
        mouse.x >= item.x - halfW &&
        mouse.x <= item.x + halfW &&
        mouse.y >= item.y - halfH &&
        mouse.y <= item.y + halfH
      ) {
        return item;
      }
    }
    return null;
  }

  #interactWith(target) {
    if (target.type === "friction-switch") {
      const next = this.onToggleFriction ? this.onToggleFriction() : "TOGGLED";
      this.interactionMessage = `Room State: ${next}`;
    } else if (target.type === "valve") {
      target.angle = (target.angle + Math.PI / 2) % (Math.PI * 2);
      target.active = !target.active;
      const deg = Math.round((target.angle * 180) / Math.PI);
      const status = target.active ? "open" : "closed";
      this.interactionMessage = `${target.label}: ${status} (${deg}°)`;
    } else if ("active" in target) {
      target.active = !target.active;
      const status = target.active ? "activated" : "standby";
      this.interactionMessage = `${target.label}: ${status}`;
    } else {
      this.interactionMessage = `Inspected ${target.label}`;
    }
    this.interactionTimer = 2.5;
  }

  render(ctx) {
    const p = this.state;

    // Idle breathing vs. walk bobbing
    const idleBob = this.isMoving ? 0 : Math.sin(this.animTime * 3.2) * 1.5;
    const walkBob = this.isMoving ? Math.abs(Math.sin(this.animTime * 11)) * 3 : 0;
    const scaleY = this.isMoving ? 1 : 1 + Math.sin(this.animTime * 3.2) * 0.03;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Ground shadow (or water ripple when wading in tidepool)
    if (this.surface === "tidepool") {
      const ripple = (Math.sin(this.animTime * 6) + 1) * 0.5;
      ctx.strokeStyle = `rgba(186, 245, 240, ${0.35 + ripple * 0.25})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, p.height / 2 - 2, 15 + ripple * 4, 7 + ripple * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, p.height / 2 - 2, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body with idle/walk animation
    ctx.translate(0, idleBob - walkBob);
    ctx.scale(1, scaleY);

    ctx.fillStyle = "#e87a5d";
    ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
    ctx.strokeStyle = "#f5ebd6";
    ctx.lineWidth = 2;
    ctx.strokeRect(-p.width / 2, -p.height / 2, p.width, p.height);

    // Facing indicator (visor/eyes)
    ctx.fillStyle = "#1b222c";
    let eyeX = 0;
    let eyeY = -6;
    if (p.facing === "left") eyeX = -6;
    else if (p.facing === "right") eyeX = 6;
    else if (p.facing === "up") eyeY = -12;

    if (p.facing !== "up") {
      ctx.fillRect(eyeX - 5, eyeY, 4, 4);
      ctx.fillRect(eyeX + 2, eyeY, 4, 4);
    }

    ctx.restore();

    // Interaction prompt above nearby object
    if (this.activePrompt) {
      ctx.save();
      ctx.fillStyle = "rgba(13, 15, 20, 0.82)";
      ctx.fillRect(this.activePrompt.x - 44, this.activePrompt.y - 48, 88, 22);
      ctx.strokeStyle = "#9fd3c7";
      ctx.lineWidth = 1;
      ctx.strokeRect(this.activePrompt.x - 44, this.activePrompt.y - 48, 88, 22);
      ctx.fillStyle = "#f5ebd6";
      ctx.font = "11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("[E] Interact", this.activePrompt.x, this.activePrompt.y - 33);
      ctx.restore();
    }

    // Brief interaction feedback banner
    if (this.interactionMessage) {
      ctx.save();
      ctx.fillStyle = "rgba(13, 15, 20, 0.82)";
      ctx.fillRect(340, 24, 280, 30);
      ctx.fillStyle = "#9fd3c7";
      ctx.font = "13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.interactionMessage, 480, 44);
      ctx.restore();
    }
  }
}
