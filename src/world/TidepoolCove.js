import { AutoclaveRig } from "./AutoclaveRig.js";

export class TidepoolCove {
  constructor(width = 960, height = 540) {
    this.width = width;
    this.height = height;
    this.levelName = "Level 1: Sheltered Cove";
    this.moonTideEddiesActive = false;
    this.autoclaveRig = new AutoclaveRig();
    this.frictionSwitch = {
      id: "friction-switch",
      type: "friction-switch",
      x: 480,
      y: 145,
      width: 38,
      height: 32,
      label: "Friction Switch",
    };
    this.autoclaveStations = [...this.autoclaveRig.getInteractables(), this.frictionSwitch];

    // Raised stone/wooden pathways & platforms (high-grip, 1.2x speed)
    this.pathways = [
      { x: 185, y: 278, width: 250, height: 34 }, // Left boardwalk toward Autoclave A-1
      { x: 525, y: 278, width: 250, height: 34 }, // Right boardwalk toward Autoclave B-2
      { x: 462, y: 165, width: 36, height: 130 }, // North path to Friction Switch
    ];

    // Shallow tidepools (wadeable, 0.72x speed)
    this.shallowPools = [
      { x: 250, y: 240, rx: 125, ry: 78, depth: 0.45, phase: 0.0 },
      { x: 640, y: 215, rx: 140, ry: 85, depth: 0.5, phase: 1.7 },
      { x: 470, y: 395, rx: 175, ry: 72, depth: 0.4, phase: 3.1 },
    ];

    // Underwater & half-submerged rocks (solid obstacles)
    this.rocks = [
      { x: 150, y: 155, radius: 30, submerged: true, moss: true },
      { x: 365, y: 170, radius: 24, submerged: true, moss: false },
      { x: 560, y: 315, radius: 28, submerged: true, moss: true },
      { x: 780, y: 165, radius: 34, submerged: false, moss: true },
      { x: 210, y: 410, radius: 26, submerged: false, moss: true },
      { x: 745, y: 420, radius: 32, submerged: true, moss: false },
    ];

    // Moving receding moon-tide eddies along designated pathways
    this.moonTideEddies = [
      {
        x: 310,
        y: 295,
        x1: 205,
        y1: 295,
        x2: 415,
        y2: 295,
        t: 0.2,
        speed: 0.28,
        baseRadius: 28,
        effectiveRadius: 28,
        phase: 0,
      },
      {
        x: 650,
        y: 295,
        x1: 545,
        y1: 295,
        x2: 755,
        y2: 295,
        t: 0.7,
        speed: 0.25,
        baseRadius: 28,
        effectiveRadius: 28,
        phase: 1.8,
      },
      {
        x: 480,
        y: 225,
        x1: 480,
        y1: 180,
        x2: 480,
        y2: 280,
        t: 0.5,
        speed: 0.32,
        baseRadius: 24,
        effectiveRadius: 24,
        phase: 3.1,
      },
    ];

    // Background decorations (kelp, starfish, shells, pebbles)
    this.kelp = [
      { x: 95, y: 190, height: 34, phase: 0.2 },
      { x: 112, y: 205, height: 26, phase: 1.1 },
      { x: 310, y: 285, height: 30, phase: 2.3 },
      { x: 690, y: 255, height: 36, phase: 0.8 },
      { x: 708, y: 268, height: 24, phase: 1.9 },
      { x: 520, y: 430, height: 28, phase: 2.9 },
    ];

    this.starfish = [
      { x: 285, y: 215, size: 9, color: "#e07a5f", rotation: 0.3 },
      { x: 605, y: 245, size: 8, color: "#f2a65a", rotation: 1.1 },
      { x: 435, y: 415, size: 10, color: "#e07a5f", rotation: 2.0 },
    ];

    this.shells = [
      { x: 185, y: 345, size: 6, color: "#e9dfd1" },
      { x: 495, y: 195, size: 5, color: "#d8cbb8" },
      { x: 670, y: 370, size: 7, color: "#e9dfd1" },
      { x: 350, y: 345, size: 5, color: "#cfc0aa" },
    ];
  }

  getSurfaceAt(x, y) {
    for (const p of this.pathways) {
      if (x >= p.x && x <= p.x + p.width && y >= p.y && y <= p.y + p.height) {
        return "pathway";
      }
    }
    for (const pool of this.shallowPools) {
      const nx = (x - pool.x) / pool.rx;
      const ny = (y - pool.y) / pool.ry;
      if (nx * nx + ny * ny <= 1) {
        return "tidepool";
      }
    }
    return "sand";
  }

  update(dt, roomFriction = "HIGH_FRICTION") {
    this.autoclaveRig.update(dt);

    if (this.moonTideEddiesActive) {
      for (const eddy of this.moonTideEddies) {
        eddy.t = (eddy.t + eddy.speed * dt) % 2;
        const pingPong = eddy.t <= 1 ? eddy.t : 2 - eddy.t;
        eddy.x = eddy.x1 + (eddy.x2 - eddy.x1) * pingPong;
        eddy.y = eddy.y1 + (eddy.y2 - eddy.y1) * pingPong;
        eddy.phase += dt * 1.8;
        // Recedes and swells: when < 14px, pathway is passable
        const swell = 0.5 + 0.5 * Math.sin(eddy.phase);
        eddy.effectiveRadius = eddy.baseRadius * (0.35 + 0.65 * swell);

        // Collision detection with rocks & autoclave nodes
        for (const rock of this.rocks) {
          const dx = eddy.x - rock.x;
          const dy = eddy.y - rock.y;
          const dist = Math.hypot(dx, dy);
          const minDist = eddy.effectiveRadius + rock.radius;
          if (dist < minDist && dist > 0.0001) {
            const push = minDist - dist;
            eddy.x += (dx / dist) * push;
            eddy.y += (dy / dist) * push;
          }
        }
        for (const node of this.autoclaveRig.nodes) {
          const halfW = node.width / 2;
          const halfH = node.height / 2;
          const cx = Math.max(node.x - halfW, Math.min(eddy.x, node.x + halfW));
          const cy = Math.max(node.y - halfH, Math.min(eddy.y, node.y + halfH));
          const dx = eddy.x - cx;
          const dy = eddy.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < eddy.effectiveRadius && dist > 0.0001) {
            const push = eddy.effectiveRadius - dist;
            eddy.x += (dx / dist) * push;
            eddy.y += (dy / dist) * push;
          }
        }
      }

      // Update pathway blocked status
      for (const p of this.pathways) {
        p.blocked = this.moonTideEddies.some((eddy) => {
          if (eddy.effectiveRadius <= 14) return false;
          const cx = Math.max(p.x, Math.min(eddy.x, p.x + p.width));
          const cy = Math.max(p.y, Math.min(eddy.y, p.y + p.height));
          return Math.hypot(eddy.x - cx, eddy.y - cy) <= eddy.effectiveRadius;
        });
      }
    }

    if (roomFriction === "ZERO_FRICTION") {
      for (const sf of this.starfish) {
        sf.rotation += 0.45 * dt;
      }
      for (const s of this.shells) {
        s.x += Math.sin(s.y * 0.05 + s.size) * 4 * dt;
      }
    }
  }

  resolveCollisions(player) {
    const playerRadius = Math.min(player.width, player.height) * 0.42;

    for (const rock of this.rocks) {
      const dx = player.x - rock.x;
      const dy = player.y - rock.y;
      const dist = Math.hypot(dx, dy);
      const minDist = playerRadius + rock.radius;

      if (dist < minDist && dist > 0.0001) {
        const push = minDist - dist;
        player.x += (dx / dist) * push;
        player.y += (dy / dist) * push;
      }
    }

    if (this.moonTideEddiesActive) {
      for (const eddy of this.moonTideEddies) {
        if (eddy.effectiveRadius <= 14) continue; // Receded: route accessible
        const dx = player.x - eddy.x;
        const dy = player.y - eddy.y;
        const dist = Math.hypot(dx, dy);
        const minDist = playerRadius + eddy.effectiveRadius;
        if (dist < minDist && dist > 0.0001) {
          const push = minDist - dist;
          player.x += (dx / dist) * push;
          player.y += (dy / dist) * push;
        }
      }
    }

    this.autoclaveRig.resolveCollisions(player, playerRadius);
  }

  render(ctx, time, roomFriction = "HIGH_FRICTION") {
    this.#renderCoveBase(ctx, time);
    this.#renderShallowPools(ctx, time);
    this.#renderPathways(ctx, time);
    this.#renderDecorations(ctx, time);
    this.#renderRocks(ctx, time);
    this.#renderFrictionSwitch(ctx, roomFriction);
    if (this.moonTideEddiesActive) {
      this.#renderMoonTideEddies(ctx, time);
    }
    this.autoclaveRig.render(ctx, time);
  }

  #renderMoonTideEddies(ctx, time) {
    for (const eddy of this.moonTideEddies) {
      const r = eddy.effectiveRadius;
      const blocking = r > 14;
      ctx.save();
      ctx.translate(eddy.x, eddy.y);

      ctx.fillStyle = blocking
        ? "rgba(56, 189, 248, 0.28)"
        : "rgba(56, 189, 248, 0.12)";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = blocking ? "#38bdf8" : "rgba(125, 211, 252, 0.45)";
      ctx.lineWidth = blocking ? 2.5 : 1.5;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -time * 30;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  #renderPathways(ctx) {
    for (const p of this.pathways) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      ctx.fillRect(p.x + 3, p.y + 4, p.width, p.height);

      ctx.fillStyle = p.blocked ? "#3b4252" : "#5c5346";
      ctx.fillRect(p.x, p.y, p.width, p.height);
      ctx.strokeStyle = p.blocked ? "#38bdf8" : "#8c7f6a";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.width, p.height);
      ctx.restore();
    }
  }

  #renderFrictionSwitch(ctx, roomFriction) {
    const sw = this.frictionSwitch;
    const isZero = roomFriction === "ZERO_FRICTION";

    ctx.save();
    ctx.translate(sw.x, sw.y);

    // Pedestal base
    ctx.fillStyle = "#334155";
    ctx.fillRect(-sw.width / 2, -sw.height / 2, sw.width, sw.height);
    ctx.strokeStyle = isZero ? "#5eead4" : "#fbbf24";
    ctx.lineWidth = 2;
    ctx.strokeRect(-sw.width / 2, -sw.height / 2, sw.width, sw.height);

    // Lever arm
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(isZero ? 10 : -10, -10);
    ctx.stroke();

    // Indicator light
    ctx.fillStyle = isZero ? "#5eead4" : "#fbbf24";
    ctx.beginPath();
    ctx.arc(isZero ? 10 : -10, -10, 4, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = "#e6eef2";
    ctx.font = "10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isZero ? "ZERO-FRICTION" : "HIGH-FRICTION", 0, sw.height / 2 + 14);

    ctx.restore();
  }

  #renderCoveBase(ctx, time) {
    // Deep cove water & sandy seabed gradient
    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, "#102836");
    bg.addColorStop(0.35, "#163b48");
    bg.addColorStop(1, "#1e4b52");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Sheltered cove cliff walls framing top & sides
    ctx.fillStyle = "#2b303a";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.width, 0);
    ctx.lineTo(this.width, 110);
    ctx.quadraticCurveTo(830, 85, 710, 95);
    ctx.quadraticCurveTo(480, 62, 260, 92);
    ctx.quadraticCurveTo(120, 80, 0, 115);
    ctx.closePath();
    ctx.fill();

    // Cliff rim highlight
    ctx.strokeStyle = "#48505e";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Sandy cove floor
    ctx.fillStyle = "rgba(194, 174, 134, 0.16)";
    ctx.beginPath();
    ctx.ellipse(this.width / 2, this.height * 0.56, 410, 195, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle animated water caustics
    ctx.save();
    ctx.strokeStyle = "rgba(148, 226, 220, 0.08)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 135 + i * 68 + Math.sin(time * 0.9 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(50, y);
      ctx.bezierCurveTo(280, y - 14, 620, y + 14, this.width - 50, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  #renderShallowPools(ctx, time) {
    for (const pool of this.shallowPools) {
      ctx.save();

      // Pool basin shadow
      ctx.fillStyle = "rgba(10, 32, 42, 0.45)";
      ctx.beginPath();
      ctx.ellipse(pool.x, pool.y + 4, pool.rx + 8, pool.ry + 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Translucent turquoise shallow water
      const grad = ctx.createRadialGradient(
        pool.x - pool.rx * 0.2,
        pool.y - pool.ry * 0.2,
        12,
        pool.x,
        pool.y,
        pool.rx
      );
      grad.addColorStop(0, "rgba(86, 207, 201, 0.42)");
      grad.addColorStop(1, "rgba(32, 118, 128, 0.28)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(pool.x, pool.y, pool.rx, pool.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated tidepool ripple ring
      const pulse = (Math.sin(time * 1.6 + pool.phase) + 1) * 0.5;
      ctx.strokeStyle = `rgba(186, 245, 240, ${0.18 + pulse * 0.18})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(
        pool.x,
        pool.y,
        pool.rx * (0.65 + pulse * 0.22),
        pool.ry * (0.65 + pulse * 0.22),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      ctx.restore();
    }
  }

  #renderDecorations(ctx, time) {
    // Shells
    for (const s of this.shells) {
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI);
      ctx.fill();
    }

    // Starfish
    for (const sf of this.starfish) {
      ctx.save();
      ctx.translate(sf.x, sf.y);
      ctx.rotate(sf.rotation);
      ctx.fillStyle = sf.color;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5;
        const innerAngle = angle + Math.PI / 5;
        const ox = Math.cos(angle) * sf.size;
        const oy = Math.sin(angle) * sf.size;
        const ix = Math.cos(innerAngle) * (sf.size * 0.42);
        const iy = Math.sin(innerAngle) * (sf.size * 0.42);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Swaying kelp
    for (const k of this.kelp) {
      const sway = Math.sin(time * 2.1 + k.phase) * 7;
      ctx.save();
      ctx.strokeStyle = "#3f8f6e";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(k.x, k.y);
      ctx.quadraticCurveTo(k.x + sway * 0.6, k.y - k.height * 0.5, k.x + sway, k.y - k.height);
      ctx.stroke();
      ctx.restore();
    }
  }

  #renderRocks(ctx, time) {
    for (const rock of this.rocks) {
      ctx.save();

      // Drop shadow
      ctx.fillStyle = "rgba(8, 18, 24, 0.42)";
      ctx.beginPath();
      ctx.ellipse(rock.x + 3, rock.y + rock.radius * 0.55, rock.radius * 0.95, rock.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rock body
      ctx.fillStyle = rock.submerged ? "#3b5663" : "#59616b";
      ctx.beginPath();
      ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
      ctx.fill();

      // Highlight
      ctx.fillStyle = rock.submerged ? "#4f7282" : "#76808c";
      ctx.beginPath();
      ctx.arc(rock.x - rock.radius * 0.25, rock.y - rock.radius * 0.25, rock.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Moss / algae patch
      if (rock.moss) {
        ctx.fillStyle = "#4c8a66";
        ctx.beginPath();
        ctx.arc(rock.x + rock.radius * 0.2, rock.y - rock.radius * 0.3, rock.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }

      // Waterline ring for submerged rocks
      if (rock.submerged) {
        const ripple = Math.sin(time * 2 + rock.x) * 2;
        ctx.strokeStyle = "rgba(170, 238, 232, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rock.x, rock.y, rock.radius + 4 + ripple, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
