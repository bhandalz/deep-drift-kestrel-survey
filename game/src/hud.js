// Heads-up display: the top instrument bar (fuel, hull, survey data,
// sites, mission clock) and the Captain's Log panel in the lower left.

import { VIEW_WIDTH, VIEW_HEIGHT, HUD_HEIGHT } from './config.js';
import { logLines } from './log.js';

function bar(ctx, x, y, width, height, fraction, color, label, valueText) {
  ctx.fillStyle = 'rgba(10, 16, 32, 0.85)';
  ctx.fillRect(x, y, width, height + 14);
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8cc';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 9);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8f1ff';
  ctx.fillText(valueText, x + width, y + 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y + 13, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 13, width * Math.max(0, Math.min(1, fraction)), height);
}

export function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(6, 10, 22, 0.92)';
  ctx.fillRect(0, 0, VIEW_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.fillRect(0, HUD_HEIGHT - 1, VIEW_WIDTH, 1);

  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#eaf3ff';
  ctx.textAlign = 'left';
  ctx.fillText('DEEP DRIFT', 16, 26);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8cc';
  ctx.fillText('survey ship KESTREL · the Vesper Reach', 16, 44);

  const fuelFraction = state.fuel / 100;
  bar(ctx, 300, 8, 170, 8, fuelFraction, state.fuel < 25 ? '#ff7a5c' : '#ffb35c', 'FUEL', `${Math.ceil(state.fuel)}`);
  const hullFraction = state.hull / 100;
  bar(ctx, 500, 8, 170, 8, hullFraction, state.hull < 30 ? '#ff5c5c' : '#7fd47f', 'HULL', `${Math.ceil(state.hull)}`);

  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8cc';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY DATA', 700, 17);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`${state.data}`, 700, 40);

  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8cc';
  ctx.fillText('SITES SURVEYED', 830, 17);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#eaf3ff';
  ctx.fillText(`${state.surveyed} / 7`, 830, 40);

  const clock = Math.max(0, state.clock);
  const minutes = Math.floor(clock / 60);
  const seconds = Math.floor(clock % 60).toString().padStart(2, '0');
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8cc';
  ctx.fillText('MISSION CLOCK', 990, 17);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = clock < 45 ? '#ff7a5c' : '#eaf3ff';
  ctx.fillText(`${minutes}:${seconds}`, 990, 40);

  // Controls hint lives at the bottom right of the chart, clear of the instruments.
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(120, 145, 180, 0.8)';
  ctx.textAlign = 'right';
  ctx.fillText('WASD / arrows — thrust · click — set course · drift to save fuel', VIEW_WIDTH - 16, VIEW_HEIGHT - 14);
  ctx.textAlign = 'left';

  // Scanning chip: floats at the top centre of the chart while a scan runs.
  if (state.scanning) {
    const percent = Math.floor(state.scanning.scanProgress * 100);
    const text = `SCANNING ${state.scanning.name.toUpperCase()} — ${percent}% · HOLD ORBIT`;
    ctx.font = '600 12.5px system-ui, sans-serif';
    const width = ctx.measureText(text).width + 28;
    const x = (VIEW_WIDTH - width) / 2;
    const y = HUD_HEIGHT + 12;
    ctx.fillStyle = 'rgba(8, 20, 34, 0.85)';
    ctx.fillRect(x, y, width, 24);
    ctx.strokeStyle = 'rgba(174, 243, 255, 0.55)';
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, 23);
    ctx.fillStyle = '#aef3ff';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW_WIDTH / 2, y + 16.5);
    ctx.textAlign = 'left';
  }
}

export function drawLogPanel(ctx, log) {
  const width = 468;
  const lineHeight = 15;
  const maxLines = 9;
  const x = 14;
  ctx.font = '12px system-ui, sans-serif';
  // Wrap the newest entries into display lines (at most 2 per entry), then
  // keep the last maxLines of them — discoveries read whole, not clipped.
  const wrapped = [];
  for (const entry of logLines(log, 8)) {
    const parts = wrapLine(ctx, entry.text, width - 20);
    for (const part of parts.slice(0, 2)) wrapped.push({ text: part, kind: entry.kind });
    if (parts.length > 2) wrapped[wrapped.length - 1].text += '…';
  }
  const lines = wrapped.slice(-maxLines);
  const height = 30 + lines.length * lineHeight;
  const y = VIEW_HEIGHT - height - 12;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.78)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.3)';
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText("CAPTAIN'S LOG", x + 10, y + 18);
  ctx.font = '12px system-ui, sans-serif';
  lines.forEach((line, i) => {
    if (line.kind === 'discovery') ctx.fillStyle = '#ffe9a8';
    else if (line.kind === 'warning') ctx.fillStyle = '#ff9a7a';
    else if (line.kind === 'cache') ctx.fillStyle = '#9ae8b0';
    else ctx.fillStyle = '#c4d4ee';
    ctx.fillText(line.text, x + 10, y + 38 + i * lineHeight);
  });
}

function wrapLine(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current ? current + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = trial;
    }
  }
  if (current) lines.push(current);
  return lines;
}
