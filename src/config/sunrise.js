// Параметры реакции «прогресс чек-листа → рассвет» и тексты финального экрана.
// Цвета — только из палитры DESIGN.md (butter / peach / coral / pink).
export const SUNRISE = {
  durationMs: 600,
  size: 176,
  // Положение центра солнца при 0 и 100% прогресса: 0 — центр на нижней
  // кромке экрана, topY — солнце полностью поднялось. Значения уходят в CSS
  // как --sun-y, поэтому разница определяет и высоту подъёма, и origin лучей.
  horizonY: 0,
  topY: -180,
  confetti: {
    particleCount: 90,
    durationMs: 2000,
    spread: 70,
    startVelocity: 28,
    scalar: 0.8,
    ticks: 180,
    shapes: ['circle', 'star'],
    colors: ['#F7D96A', '#F6C9B0', '#EE7B5E', '#F3B8D2'],
    // Слой фона: лучи не перекрывают кнопки и плитки.
    zIndex: 0,
    disableForReducedMotion: true,
  },
  message: 'Утро спасено. Ты молодец',
  historyPrompt: 'Хочешь — загляни в историю вечеров.',
}

export function sunOffsetForProgress(progress) {
  const clamped = Math.min(1, Math.max(0, progress))
  return SUNRISE.horizonY + (SUNRISE.topY - SUNRISE.horizonY) * clamped
}

// Центр солнца в координатах viewport: солнце отцентровано по X и стоит
// на нижней кромке при horizonY, дальше смещается на topY.
export function sunOriginForViewport(width, height) {
  const y = (height + SUNRISE.topY) / height
  return {
    x: 0.5,
    y: Math.min(1, Math.max(0, y)),
  }
}
