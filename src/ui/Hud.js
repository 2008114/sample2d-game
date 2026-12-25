import { RoomFriction } from "../engine/GameState.js";

export class Hud {
  render(ctx, { gameState, cove }) {
    const rig = cove.autoclaveRig;
    const [nodeA, nodeB] = rig.nodes;
    const isZero = gameState.roomFriction === RoomFriction.ZERO;

    // Count sealed & sterilized trays across both nodes
    const allSealed = rig.nodes.flatMap((n) => n.trays.filter((t) => t.sealed));
    const sterilizedCount = allSealed.filter((t) => t.sterilized).length;
    const allDone = allSealed.length > 0 && sterilizedCount === allSealed.length;

    ctx.save();

    // Top-left panel: Room Friction & Objective
    ctx.fillStyle = "rgba(13, 15, 20, 0.8)";
    ctx.fillRect(16, 14, 330, 56);
    ctx.strokeStyle = isZero ? "#5eead4" : "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 14, 330, 56);

    ctx.fillStyle = isZero ? "#5eead4" : "#fbbf24";
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      `ROOM: ${isZero ? "ZERO-FRICTION" : "HIGH-FRICTION"}  [F / Switch]`,
      26,
      33
    );

    ctx.fillStyle = allDone ? "#34d399" : "#e2e8f0";
    ctx.font = "11px 'Segoe UI', sans-serif";
    const objective = allDone
      ? "Objective Complete: All sealed trays sterilized!"
      : `${cove.levelName} · Sterilize trays (${sterilizedCount}/${allSealed.length}) · Calm Tide`;
    ctx.fillText(objective, 26, 54);

    // Top-right panel: Pressure Levels, Valve Status & Sterilization Progress
    ctx.fillStyle = "rgba(13, 15, 20, 0.8)";
    ctx.fillRect(614, 14, 330, 56);
    ctx.strokeStyle = rig.isSynced ? "#5eead4" : "#475569";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(614, 14, 330, 56);

    const statusA = rig.getPressureStatus(nodeA.pressure);
    const statusB = rig.getPressureStatus(nodeB.pressure);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.fillText(
      `A-1: ${Math.round(nodeA.pressure)} PSI (${statusA})   |   B-2: ${Math.round(nodeB.pressure)} PSI (${statusB})`,
      624,
      33
    );

    const valveSummary = rig.valves
      .map((v, i) => `V${i + 1}:${v.active ? "ON" : "OFF"}`)
      .join(" ");
    ctx.fillStyle = "#9fd3c7";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.fillText(`Valves: ${valveSummary}`, 624, 54);

    // Bottom tutorial strip
    ctx.fillStyle = "rgba(13, 15, 20, 0.78)";
    ctx.fillRect(16, 492, 928, 36);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 492, 928, 36);

    ctx.fillStyle = "#f5ebd6";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "Tutorial: [WASD/Arrows] Move  ·  [E / Click] Rotate Valves & Toggle Nodes  ·  Keep A-1 & B-2 at 30–75 PSI (SAFE) to sterilize trays  ·  [F / Switch] Toggle Friction",
      480,
      514
    );

    ctx.restore();
  }
}
