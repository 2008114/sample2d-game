export const PRESSURE_LIMITS = Object.freeze({
  MIN_SAFE: 30,
  MAX_SAFE: 75,
});

export class AutoclaveRig {
  constructor() {
    this.nodes = [
      {
        id: "node-a",
        x: 135,
        y: 295,
        width: 58,
        height: 46,
        label: "Autoclave A-1",
        active: true,
        pressure: 45,
        valveIds: ["valve-1", "valve-2"],
        completionFlash: 0,
        trays: [
          { id: "A-1a", sealed: true, sterilization: 0, sterilized: false },
          { id: "A-1b", sealed: true, sterilization: 0, sterilized: false },
        ],
      },
      {
        id: "node-b",
        x: 820,
        y: 285,
        width: 58,
        height: 46,
        label: "Autoclave B-2",
        active: true,
        pressure: 45,
        valveIds: ["valve-3", "valve-4"],
        completionFlash: 0,
        trays: [
          { id: "B-2a", sealed: true, sterilization: 0, sterilized: false },
          { id: "B-2b", sealed: false, sterilization: 0, sterilized: false },
        ],
      },
    ];
    this.valves = [
      { id: "valve-1", type: "valve", x: 92, y: 255, width: 24, height: 24, label: "Valve V-1", angle: 0, active: false },
      { id: "valve-2", type: "valve", x: 178, y: 255, width: 24, height: 24, label: "Valve V-2", angle: Math.PI / 2, active: true },
      { id: "valve-3", type: "valve", x: 777, y: 245, width: 24, height: 24, label: "Valve V-3", angle: 0, active: false },
      { id: "valve-4", type: "valve", x: 863, y: 245, width: 24, height: 24, label: "Valve V-4", angle: Math.PI / 2, active: true },
    this.completionBanner = "";
    this.completionBannerTimer = 0;
  }

  getPressureStatus(pressure) {
    if (pressure < PRESSURE_LIMITS.MIN_SAFE) return "LOW";
    if (pressure > PRESSURE_LIMITS.MAX_SAFE) return "HIGH";
    return "SAFE";
  }

  isAllSealedTraysSterilized() {
    const sealed = this.nodes.flatMap((n) => n.trays.filter((t) => t.sealed));
    return sealed.length > 0 && sealed.every((t) => t.sterilized);
  }

  areAllNodesSafe() {
    return this.nodes.every((n) => this.getPressureStatus(n.pressure) === "SAFE");
  }

  getInteractables() {
    return [...this.nodes, ...this.valves];
  }

  update(dt) {
    if (this.completionBannerTimer > 0) {
      this.completionBannerTimer = Math.max(0, this.completionBannerTimer - dt);
      if (this.completionBannerTimer === 0) {
        this.completionBanner = "";
      }
    }

    for (const node of this.nodes) {
      if (node.completionFlash > 0) {
        node.completionFlash = Math.max(0, node.completionFlash - dt);
      }

      let delta = 0;

      if (node.active) {
        for (const vid of node.valveIds) {
          const valve = this.valves.find((v) => v.id === vid);
          if (!valve) continue;
          // Open valves vent pressure; closed valves build pressure
          delta += valve.active ? -10 : 8;
        }
      } else {
        delta = -3;
      }

      node.pressure = Math.max(0, Math.min(100, node.pressure + delta * dt));
    }

    // Equalize pressure slightly between connected active nodes
    const [a, b] = this.nodes;
    const aSafe = a.active && this.getPressureStatus(a.pressure) === "SAFE";
    const bSafe = b.active && this.getPressureStatus(b.pressure) === "SAFE";
    this.isSynced = aSafe && bSafe;

    if (a.active && b.active) {
      const diff = (a.pressure - b.pressure) * 0.25 * dt;
      a.pressure = Math.max(0, Math.min(100, a.pressure - diff));
      b.pressure = Math.max(0, Math.min(100, b.pressure + diff));
    }

    // Sterilize sealed trays; synchronized nodes run at full rate (18%/s), single at 9%/s
    const rate = this.isSynced ? 18 : 9;
    for (const node of this.nodes) {
      if (node.active && this.getPressureStatus(node.pressure) === "SAFE") {
        for (const tray of node.trays) {
          if (tray.sealed && !tray.sterilized) {
            tray.sterilization = Math.min(100, tray.sterilization + rate * dt);
            if (tray.sterilization >= 100) {
              tray.sterilized = true;
              node.completionFlash = 1.2;
              this.completionBanner = `Tray ${tray.id} Sterilized!`;
              this.completionBannerTimer = 2.5;
            }
          }
        }
      }
    }
  }

  resolveCollisions(player, playerRadius) {
    for (const node of this.nodes) {
      const halfW = node.width / 2;
      const halfH = node.height / 2;
      const closestX = Math.max(node.x - halfW, Math.min(player.x, node.x + halfW));
      const closestY = Math.max(node.y - halfH, Math.min(player.y, node.y + halfH));
      const dx = player.x - closestX;
      const dy = player.y - closestY;
      const dist = Math.hypot(dx, dy);

      if (dist < playerRadius && dist > 0.0001) {
        const push = playerRadius - dist;
        player.x += (dx / dist) * push;
        player.y += (dy / dist) * push;
      }
    }
  }

  render(ctx, time) {
    this.#renderConduit(ctx, time);
    for (const node of this.nodes) {
      this.#renderNode(ctx, node, time);
    }
    for (const valve of this.valves) {
      this.#renderValve(ctx, valve, time);
    }

    if (this.completionBanner) {
      ctx.save();
      ctx.fillStyle = "rgba(13, 15, 20, 0.85)";
      ctx.fillRect(360, 62, 240, 28);
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(360, 62, 240, 28);
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "bold 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.completionBanner, 480, 81);
      ctx.restore();
    }
  }

  #renderConduit(ctx, time) {
    const [a, b] = this.nodes;
    const bothActive = a.active && b.active;

    ctx.save();
    // Outer insulated pipe
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 10);
    ctx.bezierCurveTo(a.x + 180, a.y + 95, b.x - 180, b.y + 95, b.x, b.y + 10);
    ctx.stroke();

    // Inner eddy flow line
    ctx.strokeStyle = this.isSynced
      ? "rgba(94, 234, 212, 0.85)"
      : bothActive
        ? "rgba(251, 191, 36, 0.45)"
        : "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 4;
    if (bothActive) {
      ctx.setLineDash([12, 14]);
      ctx.lineDashOffset = -time * (this.isSynced ? 48 : 24);
    }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 10);
    ctx.bezierCurveTo(a.x + 180, a.y + 95, b.x - 180, b.y + 95, b.x, b.y + 10);
    ctx.stroke();

    // Sync status badge at conduit midpoint
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2 + 64;
    ctx.fillStyle = "rgba(13, 15, 20, 0.78)";
    ctx.fillRect(midX - 58, midY - 11, 116, 20);
    ctx.fillStyle = this.isSynced ? "#5eead4" : "#fbbf24";
    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(this.isSynced ? "EDDY SYNCED (2x)" : "UNSYNCED (1x)", midX, midY + 3);
    ctx.restore();
  }

  #renderNode(ctx, node, time) {
    ctx.save();
    ctx.translate(node.x, node.y);

    // Stone mounting pad
    ctx.fillStyle = "#3a404a";
    ctx.fillRect(-node.width / 2 - 6, -node.height / 2 - 4, node.width + 12, node.height + 8);

    // Autoclave chamber housing
    ctx.fillStyle = "#9aa5b1";
    ctx.fillRect(-node.width / 2, -node.height / 2, node.width, node.height);
    ctx.strokeStyle = "#4b5563";
    ctx.lineWidth = 2;
    ctx.strokeRect(-node.width / 2, -node.height / 2, node.width, node.height);

    // Eddy pressure port
    const status = this.getPressureStatus(node.pressure);
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-13, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    if (status !== "SAFE") {
      const pulse = 0.45 + Math.sin(time * 6) * 0.35;
      ctx.strokeStyle =
        status === "HIGH"
          ? `rgba(248, 113, 113, ${pulse})`
          : `rgba(251, 191, 36, ${pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-13, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Status LED
    const blink = Math.sin(time * 3.5) > 0 ? "#6ee7b7" : "#34d399";
    ctx.fillStyle = node.active ? blink : "#f87171";
    ctx.beginPath();
    ctx.arc(-13, -15, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Sealed tray compartments (right side of housing)
    node.trays.forEach((tray, idx) => {
      const ty = -14 + idx * 16;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(2, ty, 22, 12);

      // Sterilization progress fill
      if (tray.sealed && tray.sterilization > 0) {
        ctx.fillStyle = tray.sterilized
          ? "rgba(52, 211, 153, 0.55)"
          : "rgba(94, 234, 212, 0.4)";
        ctx.fillRect(2, ty, 22 * (tray.sterilization / 100), 12);
      }

      ctx.strokeStyle = tray.sterilized
        ? "#34d399"
        : tray.sealed
          ? "#5eead4"
          : "#fbbf24";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(2, ty, 22, 12);

      // Seal latch dot
      ctx.fillStyle = tray.sterilized
        ? "#34d399"
        : tray.sealed
          ? "#5eead4"
          : "#fbbf24";
      ctx.fillRect(19, ty + 4, 3, 4);
    });

    // Label & pressure readout
    ctx.fillStyle = "#e6eef2";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(node.label, 0, node.height / 2 + 16);

    // Pressure bar with safe-zone markers
    const barW = 58;
    const barH = 6;
    const barX = -barW / 2;
    const barY = node.height / 2 + 22;
    const ratio = node.pressure / 100;
    const statusColor =
      status === "HIGH" ? "#f87171" : status === "LOW" ? "#fbbf24" : "#5eead4";

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = statusColor;
    ctx.fillRect(barX, barY, barW * ratio, barH);

    // Min/Max safe limit ticks
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fillRect(barX + barW * (PRESSURE_LIMITS.MIN_SAFE / 100), barY - 1, 1.5, barH + 2);
    ctx.fillRect(barX + barW * (PRESSURE_LIMITS.MAX_SAFE / 100), barY - 1, 1.5, barH + 2);

    // Completion flash ring
    if (node.completionFlash > 0) {
      ctx.strokeStyle = `rgba(52, 211, 153, ${node.completionFlash * 0.8})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(
        -node.width / 2 - 5,
        -node.height / 2 - 5,
        node.width + 10,
        node.height + 10
      );
    }

    // PSI & status badge
    ctx.fillStyle = statusColor;
    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    ctx.fillText(`${Math.round(node.pressure)} PSI · ${status}`, 0, node.height / 2 + 40);

    // Sterilization progress & timer
    const sealedTrays = node.trays.filter((t) => t.sealed);
    const doneCount = sealedTrays.filter((t) => t.sterilized).length;
    const activeTray = sealedTrays.find((t) => !t.sterilized);

    if (sealedTrays.length > 0) {
      ctx.font = "10px 'Segoe UI', sans-serif";
      if (doneCount === sealedTrays.length) {
        ctx.fillStyle = "#34d399";
        ctx.fillText(`Sterilized ${doneCount}/${sealedTrays.length} ✓`, 0, node.height / 2 + 53);
      } else if (activeTray) {
        const pct = Math.round(activeTray.sterilization);
        const remSec = ((100 - activeTray.sterilization) / 18).toFixed(1);
        ctx.fillStyle = status === "SAFE" && node.active ? "#9fd3c7" : "#94a3b8";
        ctx.fillText(
          `${activeTray.id}: ${pct}% (${remSec}s)`,
          0,
          node.height / 2 + 53
        );
      }
    }

    ctx.restore();
  }

  #renderValve(ctx, valve, time) {
    ctx.save();
    ctx.translate(valve.x, valve.y);

    // Valve stem
    ctx.fillStyle = "#475569";
    ctx.fillRect(-3, 6, 6, 10);

    // Rotating wheel
    ctx.save();
    ctx.rotate(valve.angle);
    ctx.strokeStyle = valve.active ? "#5eead4" : "#94a3b8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();

    // Cross spokes
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(0, -9);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.restore();

    // Rising steam puffs when active
    if (valve.active) {
      for (let i = 0; i < 3; i++) {
        const phase = (time * 1.4 + i * 0.33) % 1;
        const py = -12 - phase * 22;
        const px = Math.sin(time * 3 + i * 2) * 4;
        ctx.fillStyle = `rgba(226, 242, 245, ${(1 - phase) * 0.45})`;
        ctx.beginPath();
        ctx.arc(px, py, 3 + phase * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
