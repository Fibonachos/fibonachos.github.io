(() => {
  'use strict';

  const gcd = (left, right) => {
    let a = Math.abs(left);
    let b = Math.abs(right);
    while (b !== 0) {
      [a, b] = [b, a % b];
    }
    return a;
  };

  const lcm = (left, right) => Math.abs(left * right) / gcd(left, right);

  const makeRhythmString = (a, b) => {
    const gridSize = lcm(a, b);
    const ticksA = new Set();
    const ticksB = new Set();
    for (let index = 0; index < a; index += 1) {
      ticksA.add((gridSize / a) * index);
    }
    for (let index = 0; index < b; index += 1) {
      ticksB.add((gridSize / b) * index);
    }

    let result = '';
    for (let position = 0; position < gridSize; position += 1) {
      const inA = ticksA.has(position);
      const inB = ticksB.has(position);
      if (inA && inB) result += '*';
      else if (inA) result += '1';
      else if (inB) result += '0';
    }
    return result;
  };

  const commonPrefixLength = (left, right) => {
    let length = 0;
    while (length < left.length && length < right.length && left[length] === right[length]) {
      length += 1;
    }
    return length;
  };

  const comparisonForm = document.querySelector('#rhythm-compare-form');
  if (comparisonForm) {
    comparisonForm.hidden = false;
    const presets = document.querySelector('#rhythm-presets');
    if (presets) presets.hidden = false;

    const inputIds = ['left-a', 'left-b', 'right-a', 'right-b'];
    const inputs = Object.fromEntries(
      inputIds.map((id) => [id, document.querySelector(`#${id}`)])
    );
    const leftRatioOutput = document.querySelector('#comparison-left-ratio');
    const rightRatioOutput = document.querySelector('#comparison-right-ratio');
    const leftStringOutput = document.querySelector('#comparison-left-string');
    const rightStringOutput = document.querySelector('#comparison-right-string');
    const determinantOutput = document.querySelector('#comparison-determinant');
    const verdictOutput = document.querySelector('#comparison-verdict');
    const noteOutput = document.querySelector('#comparison-note');

    const renderString = (element, value, prefixLength) => {
      const prefix = document.createElement('mark');
      prefix.className = 'common-prefix';
      prefix.textContent = value.slice(0, prefixLength);
      const remainder = document.createElement('span');
      remainder.textContent = value.slice(prefixLength);
      element.replaceChildren(prefix, remainder);
    };

    const parseRatio = (firstInput, secondInput) => {
      const rawA = Number(firstInput.value);
      const rawB = Number(secondInput.value);
      const firstValid = Number.isInteger(rawA) && rawA >= 1 && rawA <= 64;
      const secondValid = Number.isInteger(rawB) && rawB >= 1 && rawB <= 64;
      firstInput.setAttribute('aria-invalid', firstValid ? 'false' : 'true');
      secondInput.setAttribute('aria-invalid', secondValid ? 'false' : 'true');
      if (!firstValid || !secondValid) return null;

      const divisor = gcd(rawA, rawB);
      const a = rawA / divisor;
      const b = rawB / divisor;
      return {
        rawA,
        rawB,
        a,
        b,
        reduced: divisor > 1,
        label: `${a}:${b}`,
        string: makeRhythmString(a, b)
      };
    };

    const updateComparison = () => {
      const left = parseRatio(inputs['left-a'], inputs['left-b']);
      const right = parseRatio(inputs['right-a'], inputs['right-b']);
      if (!left || !right) {
        leftRatioOutput.textContent = '—';
        rightRatioOutput.textContent = '—';
        leftStringOutput.textContent = 'Enter values from 1 to 64.';
        rightStringOutput.textContent = 'Enter values from 1 to 64.';
        verdictOutput.textContent = 'Enter positive integers from 1 to 64 in all four fields.';
        determinantOutput.textContent = 'The comparison could not be generated.';
        noteOutput.textContent = '';
        return;
      }

      const prefixLength = commonPrefixLength(left.string, right.string);
      const determinant = Math.abs(left.a * right.b - left.b * right.a);
      const leftIsSmaller = left.a <= right.a && left.b <= right.b;
      const rightIsSmaller = right.a <= left.a && right.b <= left.b;
      const smaller = leftIsSmaller ? left : rightIsSmaller ? right : null;
      const theoremApplies = determinant === 1 && smaller !== null;

      leftRatioOutput.textContent = left.label;
      rightRatioOutput.textContent = right.label;
      renderString(leftStringOutput, left.string, prefixLength);
      renderString(rightStringOutput, right.string, prefixLength);
      determinantOutput.textContent = `|${left.a} × ${right.b} − ${left.b} × ${right.a}| = ${determinant}`;

      if (theoremApplies) {
        const predictedLength = smaller.a + smaller.b - 1;
        verdictOutput.textContent = `Farey neighbours. The theorem predicts agreement through ${predictedLength} characters; this generated pair agrees through ${prefixLength}.`;
      } else if (determinant === 1) {
        verdictOutput.textContent = `Farey neighbours, but this ordering does not meet the displayed theorem's component-wise assumptions. The generated common prefix has length ${prefixLength}.`;
      } else {
        verdictOutput.textContent = `Not Farey neighbours. The theorem makes no prediction for this pair; the generated common prefix has length ${prefixLength}.`;
      }

      const reductions = [left, right]
        .filter((ratio) => ratio.reduced)
        .map((ratio) => `${ratio.rawA}:${ratio.rawB} to ${ratio.label}`);
      noteOutput.textContent = reductions.length > 0
        ? `Inputs reduced from ${reductions.join(' and ')} before comparison.`
        : `String lengths: ${left.string.length} and ${right.string.length} characters.`;
    };

    comparisonForm.addEventListener('submit', (event) => {
      event.preventDefault();
      updateComparison();
    });

    presets?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-rhythm-preset]');
      if (!button) return;
      const values = button.dataset.rhythmPreset.split(',');
      inputIds.forEach((id, index) => {
        inputs[id].value = values[index];
      });
      updateComparison();
    });
  }

  const canvas = document.querySelector('#polygon-canvas');
  if (!canvas) return;

  const fallbackImage = document.querySelector('#polygon-fallback');
  canvas.hidden = false;
  if (fallbackImage) fallbackImage.hidden = true;

  const animationControls = document.querySelector('#animation-controls');
  if (animationControls) animationControls.hidden = false;

  const sidesInput = document.querySelector('#polygon-sides');
  const sidesOutput = document.querySelector('#polygon-sides-output');
  const directionSelect = document.querySelector('#polygon-direction');
  const toggleButton = document.querySelector('#polygon-toggle');
  const resetButton = document.querySelector('#polygon-reset');
  const soundToggleButton = document.querySelector('#polygon-sound-toggle');
  const volumeInput = document.querySelector('#polygon-volume');
  const volumeOutput = document.querySelector('#polygon-volume-output');
  const soundNote = document.querySelector('#polygon-sound-note');
  const status = document.querySelector('#polygon-status');
  const history = document.querySelector('#polygon-history');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const context = canvas.getContext('2d');

  const logicalWidth = 900;
  const logicalHeight = 620;
  const fullTurn = Math.PI * 2;
  const eventEpsilon = 1e-9;
  const groupingEpsilon = 1e-8;
  const angularSpeed = Math.PI / 30; // Six degrees per second.
  const audioLookAheadSeconds = 0.12;
  const audioSchedulerIntervalMs = 30;
  const noteNames = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'F#', 'B', 'E', 'A', 'D', 'G'];
  const midiByNoteName = new Map([
    ['C', 60],
    ['F', 65],
    ['Bb', 70],
    ['Eb', 63],
    ['Ab', 68],
    ['Db', 61],
    ['F#', 66],
    ['B', 71],
    ['E', 64],
    ['A', 69],
    ['D', 62],
    ['G', 67]
  ]);
  const colours = {
    background: '#fffdfa',
    text: '#22211f',
    muted: '#67635d',
    accent: '#8b3d24',
    green: '#4f785d',
    rule: '#cdc7bd'
  };

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioSupported = Boolean(AudioContextClass);
  let audioContext = null;
  let masterGain = null;
  let soundEnabled = true;
  let audioSchedulerId = null;
  const activeVoices = new Set();

  let sides = Number.parseInt(sidesInput.value, 10);
  let direction = directionSelect.value;
  let rotation = 0;
  let playing = false;
  let starting = false;
  let frameRequest = null;
  let recentIntersections = [];
  let intersectionSchedule = [];
  let latestIntersection = null;
  let pausedStatusBase = `Paused. ${sides}-gon at its starting position.`;

  // The audio clock is the timing source when Web Audio is available. A performance
  // clock fallback keeps the visual animation functional in older browsers.
  let clockSource = 'performance';
  let playbackAnchorRotation = 0;
  let playbackAnchorTime = 0;
  let audioScheduledThroughRotation = 0;

  const normalizeAngle = (angle) => ((angle % fullTurn) + fullTurn) % fullTurn;

  const angularDistance = (left, right) => {
    const difference = Math.abs(normalizeAngle(left) - normalizeAngle(right));
    return Math.min(difference, fullTurn - difference);
  };

  const directionSign = () => (direction === 'clockwise' ? 1 : -1);

  const formatIntersection = (intersection) => intersection.noteNames.join(' + ');

  const buildIntersectionSchedule = (polygonSides) => {
    // A crossing occurs when rotation + vertexOffset ≡ noteOffset (mod 2π).
    // Equal phases are grouped, so only genuinely simultaneous crossings form chords.
    const rawEvents = [];

    for (let vertexIndex = 0; vertexIndex < polygonSides; vertexIndex += 1) {
      const vertexOffset = vertexIndex * fullTurn / polygonSides;
      for (let noteIndex = 0; noteIndex < noteNames.length; noteIndex += 1) {
        const noteOffset = noteIndex * fullTurn / noteNames.length;
        let phase = normalizeAngle(noteOffset - vertexOffset);
        if (phase > fullTurn - groupingEpsilon) phase = 0;
        rawEvents.push({ phase, noteIndex });
      }
    }

    rawEvents.sort((left, right) => left.phase - right.phase || left.noteIndex - right.noteIndex);

    const groupedEvents = [];
    rawEvents.forEach(({ phase, noteIndex }) => {
      let event = groupedEvents[groupedEvents.length - 1];
      if (!event || Math.abs(event.phase - phase) > groupingEpsilon) {
        event = { phase, noteIndices: [] };
        groupedEvents.push(event);
      }
      if (!event.noteIndices.includes(noteIndex)) event.noteIndices.push(noteIndex);
    });

    const schedule = groupedEvents.map((event) => {
      const noteIndices = [...event.noteIndices].sort((left, right) => left - right);
      return {
        phase: event.phase,
        noteIndices,
        noteNames: noteIndices.map((index) => noteNames[index])
      };
    });

    schedule.forEach((event, index) => {
      event.scheduleIndex = index;
    });
    return schedule;
  };

  const minimumScheduleGap = () => {
    if (intersectionSchedule.length < 2) return fullTurn;
    let minimum = fullTurn;
    intersectionSchedule.forEach((event, index) => {
      const next = intersectionSchedule[(index + 1) % intersectionSchedule.length];
      const nextPhase = index === intersectionSchedule.length - 1
        ? next.phase + fullTurn
        : next.phase;
      minimum = Math.min(minimum, nextPhase - event.phase);
    });
    return minimum;
  };

  const intersectionNearRotation = (angle, tolerance) => {
    if (intersectionSchedule.length === 0) return null;
    const phase = normalizeAngle(angle);
    let closest = null;
    let closestDistance = Number.POSITIVE_INFINITY;

    intersectionSchedule.forEach((event) => {
      const distance = angularDistance(event.phase, phase);
      if (distance <= tolerance && distance < closestDistance) {
        closest = event;
        closestDistance = distance;
      }
    });

    return closest;
  };

  // Detect exact event phases swept between two rotations. Returning the unwrapped
  // occurrence angle lets both the visual history and audio scheduler use one source
  // of truth without a spatial tolerance.
  const intersectionOccurrencesCrossed = (fromRotation, toRotation) => {
    if (Math.abs(toRotation - fromRotation) <= eventEpsilon) return [];
    const movingClockwise = toRotation > fromRotation;
    const crossed = [];

    intersectionSchedule.forEach((event) => {
      if (movingClockwise) {
        let cycle = Math.floor((fromRotation - event.phase) / fullTurn) + 1;
        let occurrence = event.phase + cycle * fullTurn;
        while (occurrence <= toRotation + eventEpsilon) {
          crossed.push({ occurrence, event });
          cycle += 1;
          occurrence = event.phase + cycle * fullTurn;
        }
      } else {
        let cycle = Math.ceil((fromRotation - event.phase) / fullTurn) - 1;
        let occurrence = event.phase + cycle * fullTurn;
        while (occurrence >= toRotation - eventEpsilon) {
          crossed.push({ occurrence, event });
          cycle -= 1;
          occurrence = event.phase + cycle * fullTurn;
        }
      }
    });

    crossed.sort((left, right) => movingClockwise
      ? left.occurrence - right.occurrence
      : right.occurrence - left.occurrence);
    return crossed;
  };

  const renderHistory = () => {
    if (!history) return;
    if (recentIntersections.length === 0) {
      const emptyItem = document.createElement('li');
      emptyItem.textContent = 'Play the polygon to record a sequence.';
      history.replaceChildren(emptyItem);
      return;
    }

    history.replaceChildren(...recentIntersections.map((notes) => {
      const item = document.createElement('li');
      item.textContent = notes;
      return item;
    }));
  };

  const resetHistory = () => {
    recentIntersections = [];
    renderHistory();
  };

  const recordIntersection = (intersection) => {
    latestIntersection = intersection;
    recentIntersections = [
      ...recentIntersections,
      formatIntersection(intersection)
    ].slice(-8);
    renderHistory();
  };

  const setInitialIntersection = () => {
    latestIntersection = intersectionNearRotation(rotation, groupingEpsilon);
  };

  const soundStatusSentence = () => {
    if (!audioSupported) return 'Sound unavailable.';
    return soundEnabled ? 'Sound on.' : 'Sound off.';
  };

  const setPausedStatus = (message) => {
    pausedStatusBase = message;
    status.textContent = `${message} ${soundStatusSentence()}`;
  };

  const updatePlayingStatus = () => {
    const directionLabel = direction === 'clockwise' ? 'clockwise' : 'anti-clockwise';
    const intersectionText = latestIntersection
      ? ` Latest intersection: ${formatIntersection(latestIntersection)}.`
      : ' Waiting for the next intersection.';
    status.textContent = `Playing ${directionLabel}. ${soundStatusSentence()}${intersectionText}`;
  };

  const updateSoundControls = () => {
    if (volumeOutput && volumeInput) {
      volumeOutput.value = `${volumeInput.value}%`;
      volumeOutput.textContent = `${volumeInput.value}%`;
    }

    if (!soundToggleButton || !volumeInput) return;
    if (!audioSupported) {
      soundEnabled = false;
      soundToggleButton.textContent = 'Sound unavailable';
      soundToggleButton.setAttribute('aria-pressed', 'false');
      soundToggleButton.disabled = true;
      volumeInput.disabled = true;
      if (soundNote) {
        soundNote.textContent = 'This browser does not provide the Web Audio API. The visual sequence remains available without sound.';
      }
      return;
    }

    soundToggleButton.disabled = false;
    volumeInput.disabled = false;
    soundToggleButton.textContent = soundEnabled ? 'Sound on' : 'Sound off';
    soundToggleButton.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
  };

  const requestedVolume = () => {
    if (!volumeInput) return 0.55;
    return Math.max(0, Math.min(1, Number(volumeInput.value) / 100));
  };

  const applyMasterGain = () => {
    if (!audioContext || !masterGain) return;
    const now = audioContext.currentTime;
    const target = soundEnabled ? requestedVolume() : 0;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(target, now, 0.015);
  };

  const ensureAudioContext = async () => {
    if (!audioSupported || !AudioContextClass) return false;

    try {
      if (!audioContext) {
        try {
          audioContext = new AudioContextClass({ latencyHint: 'interactive' });
        } catch (error) {
          // Older WebKit implementations may not accept constructor options.
          audioContext = new AudioContextClass();
        }
        masterGain = audioContext.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(audioContext.destination);
      }
      if (audioContext.state === 'suspended') await audioContext.resume();
      applyMasterGain();
      return audioContext.state === 'running';
    } catch (error) {
      audioSupported = false;
      updateSoundControls();
      setPausedStatus(pausedStatusBase);
      return false;
    }
  };

  const silenceActiveVoices = () => {
    if (!audioContext) {
      activeVoices.clear();
      return;
    }

    const now = audioContext.currentTime;
    activeVoices.forEach((voice) => {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
        voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        voice.oscillator.stop(now + 0.02);
      } catch (error) {
        // A voice may already have ended between iteration and cancellation.
      }
    });
    activeVoices.clear();
  };

  const gapAfterIntersection = (intersection) => {
    if (intersectionSchedule.length < 2) return fullTurn;
    const index = intersection.scheduleIndex;

    if (direction === 'clockwise') {
      const next = intersectionSchedule[(index + 1) % intersectionSchedule.length];
      const gap = normalizeAngle(next.phase - intersection.phase);
      return gap > eventEpsilon ? gap : fullTurn;
    }

    const previous = intersectionSchedule[
      (index - 1 + intersectionSchedule.length) % intersectionSchedule.length
    ];
    const gap = normalizeAngle(intersection.phase - previous.phase);
    return gap > eventEpsilon ? gap : fullTurn;
  };

  const midiToFrequency = (midi) => 440 * (2 ** ((midi - 69) / 12));

  const scheduleIntersectionSound = (intersection, requestedStartTime) => {
    if (!soundEnabled || !audioContext || !masterGain || audioContext.state !== 'running') return;

    const now = audioContext.currentTime;
    // A stalled main thread should not release a burst of overdue notes.
    if (requestedStartTime < now - 0.05) return;

    const startTime = Math.max(requestedStartTime, now + 0.004);
    const secondsToNextEvent = gapAfterIntersection(intersection) / angularSpeed;
    const duration = Math.max(0.14, Math.min(0.72, secondsToNextEvent * 0.52));
    const voicePeak = 0.16 / Math.sqrt(Math.max(1, intersection.noteNames.length));

    intersection.noteNames.forEach((noteName) => {
      const midi = midiByNoteName.get(noteName);
      if (midi === undefined) return;

      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = midiToFrequency(midi);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(voicePeak, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      oscillator.connect(gain);
      gain.connect(masterGain);

      const voice = { oscillator, gain };
      activeVoices.add(voice);
      oscillator.addEventListener('ended', () => activeVoices.delete(voice), { once: true });
      oscillator.start(startTime);
      oscillator.stop(startTime + duration + 0.025);
    });
  };

  const clockNow = () => {
    if (clockSource === 'audio' && audioContext) return audioContext.currentTime;
    return window.performance.now() / 1000;
  };

  const rotationAtClockTime = (time) => {
    const elapsed = Math.max(0, time - playbackAnchorTime);
    return playbackAnchorRotation + directionSign() * angularSpeed * elapsed;
  };

  const currentClockRotation = () => rotationAtClockTime(clockNow());

  const occurrenceAudioTime = (occurrence) => {
    const signedAngularDistance = occurrence - playbackAnchorRotation;
    return playbackAnchorTime + signedAngularDistance / (directionSign() * angularSpeed);
  };

  const scheduleAudioWindow = () => {
    if (!playing || clockSource !== 'audio' || !audioContext) return;

    const horizonTime = audioContext.currentTime + audioLookAheadSeconds;
    const horizonRotation = rotationAtClockTime(horizonTime);
    const occurrences = intersectionOccurrencesCrossed(
      audioScheduledThroughRotation,
      horizonRotation
    );

    if (soundEnabled) {
      occurrences.forEach(({ occurrence, event }) => {
        scheduleIntersectionSound(event, occurrenceAudioTime(occurrence));
      });
    }
    audioScheduledThroughRotation = horizonRotation;
  };

  const stopAudioScheduler = () => {
    if (audioSchedulerId !== null) {
      window.clearInterval(audioSchedulerId);
      audioSchedulerId = null;
    }
  };

  const startAudioScheduler = () => {
    stopAudioScheduler();
    scheduleAudioWindow();
    audioSchedulerId = window.setInterval(scheduleAudioWindow, audioSchedulerIntervalMs);
  };

  const configureCanvas = () => {
    const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(logicalWidth * ratio);
    canvas.height = Math.round(logicalHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const draw = () => {
    const width = logicalWidth;
    const height = logicalHeight;
    const centerX = width / 2;
    const centerY = height / 2 + 18;
    const radius = Math.min(width * 0.31, height * 0.36);
    const labelRadius = radius + 45;
    const startAngle = -Math.PI / 2;
    const circleAngles = Array.from(
      { length: 12 },
      (_, index) => startAngle + index * (fullTurn / 12)
    );
    const polygonAngles = Array.from(
      { length: sides },
      (_, index) => startAngle + rotation + index * (fullTurn / sides)
    );
    // Keep the visual highlight window narrower than the gap between event phases.
    const visualTolerance = Math.min(5 / radius, minimumScheduleGap() * 0.22);
    const visualIntersection = intersectionNearRotation(rotation, visualTolerance);
    const highlightedNoteIndices = new Set(visualIntersection?.noteIndices ?? []);

    context.clearRect(0, 0, width, height);
    context.fillStyle = colours.background;
    context.fillRect(0, 0, width, height);

    context.fillStyle = colours.text;
    context.font = '600 22px system-ui, sans-serif';
    context.textAlign = 'left';
    context.fillText('Rotating polygon on the circle of fifths', 34, 43);
    context.fillStyle = colours.muted;
    context.font = '16px system-ui, sans-serif';
    context.fillText(`${sides}-gon · ${direction === 'clockwise' ? 'clockwise' : 'anti-clockwise'}`, 34, 72);

    context.strokeStyle = colours.text;
    context.lineWidth = 1.7;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, fullTurn);
    context.stroke();

    const polygonPoints = polygonAngles.map((angle) => ({
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    }));

    context.strokeStyle = colours.green;
    context.lineWidth = 3.5;
    context.lineJoin = 'round';
    context.beginPath();
    polygonPoints.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    });
    context.closePath();
    context.stroke();

    circleAngles.forEach((angle, index) => {
      const close = highlightedNoteIndices.has(index);
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      const labelX = centerX + labelRadius * Math.cos(angle);
      const labelY = centerY + labelRadius * Math.sin(angle);

      context.fillStyle = close ? colours.accent : colours.text;
      context.beginPath();
      context.arc(x, y, close ? 7.5 : 5, 0, fullTurn);
      context.fill();

      context.font = close ? '700 20px Georgia, serif' : '18px Georgia, serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(noteNames[index], labelX, labelY);
    });

    let readout;
    if (sides <= 4) {
      readout = visualIntersection
        ? `Intersection: ${formatIntersection(visualIntersection)}`
        : 'No vertex at a note point';
    } else if (latestIntersection) {
      readout = `Latest intersection: ${formatIntersection(latestIntersection)}`;
    } else {
      readout = 'Waiting for the next intersection';
    }

    context.textAlign = 'right';
    context.textBaseline = 'alphabetic';
    context.fillStyle = colours.muted;
    context.font = '15px system-ui, sans-serif';
    context.fillText(readout, width - 34, 72);
  };

  const updateRotationFromClock = () => {
    if (!playing) return [];
    const nextRotation = currentClockRotation();
    const crossed = intersectionOccurrencesCrossed(rotation, nextRotation);
    crossed.forEach(({ event }) => recordIntersection(event));
    rotation = nextRotation;
    return crossed;
  };

  const stop = (message = 'Paused.') => {
    if (playing) updateRotationFromClock();
    playing = false;
    starting = false;
    toggleButton.disabled = false;
    toggleButton.textContent = 'Play';
    toggleButton.setAttribute('aria-pressed', 'false');
    if (frameRequest !== null) {
      window.cancelAnimationFrame(frameRequest);
      frameRequest = null;
    }
    stopAudioScheduler();
    silenceActiveVoices();
    setPausedStatus(message);
    draw();
  };

  const animate = () => {
    if (!playing) return;
    const crossed = updateRotationFromClock();
    if (crossed.length > 0) updatePlayingStatus();
    draw();
    frameRequest = window.requestAnimationFrame(animate);
  };

  const start = async () => {
    if (starting || playing) return;
    if (reducedMotion.matches) {
      stop('Animation remains paused because reduced motion is enabled.');
      return;
    }

    starting = true;
    toggleButton.disabled = true;
    const audioReady = await ensureAudioContext();
    clockSource = audioReady ? 'audio' : 'performance';
    playbackAnchorRotation = rotation;
    // A brief lead-in gives the initial synthesized note time to be scheduled cleanly.
    playbackAnchorTime = clockNow() + (audioReady ? 0.045 : 0);
    audioScheduledThroughRotation = rotation;

    const currentIntersection = recentIntersections.length === 0
      ? intersectionNearRotation(rotation, groupingEpsilon)
      : null;
    if (currentIntersection) recordIntersection(currentIntersection);

    playing = true;
    starting = false;
    toggleButton.disabled = false;
    toggleButton.textContent = 'Pause';
    toggleButton.setAttribute('aria-pressed', 'true');
    updatePlayingStatus();

    if (audioReady) {
      if (currentIntersection && soundEnabled) {
        scheduleIntersectionSound(currentIntersection, playbackAnchorTime);
      }
      startAudioScheduler();
    }
    frameRequest = window.requestAnimationFrame(animate);
  };

  toggleButton.setAttribute('aria-pressed', 'false');
  toggleButton.addEventListener('click', async () => {
    if (playing) stop('Paused.');
    else await start();
  });

  resetButton.addEventListener('click', () => {
    stop('Paused.');
    rotation = 0;
    resetHistory();
    setInitialIntersection();
    setPausedStatus(`Paused. ${sides}-gon at its starting position.`);
    draw();
  });

  sidesInput.addEventListener('input', () => {
    stop('Paused.');
    sides = Number.parseInt(sidesInput.value, 10);
    sidesOutput.value = String(sides);
    sidesOutput.textContent = String(sides);
    intersectionSchedule = buildIntersectionSchedule(sides);
    rotation = 0;
    resetHistory();
    setInitialIntersection();
    setPausedStatus(`Paused. ${sides}-gon at its starting position.`);
    draw();
  });

  directionSelect.addEventListener('change', () => {
    stop('Paused.');
    direction = directionSelect.value;
    resetHistory();
    latestIntersection = intersectionNearRotation(rotation, groupingEpsilon);
    setPausedStatus(`Paused. Direction set to ${direction === 'clockwise' ? 'clockwise' : 'anti-clockwise'}.`);
    draw();
  });

  soundToggleButton?.addEventListener('click', async () => {
    if (!audioSupported) return;
    soundEnabled = !soundEnabled;
    updateSoundControls();

    if (!soundEnabled) {
      silenceActiveVoices();
      applyMasterGain();
    } else {
      const audioReady = playing ? await ensureAudioContext() : true;
      applyMasterGain();
      if (playing && audioReady && audioContext) {
        // Reschedule only future events; no sound is replayed for the elapsed silent span.
        audioScheduledThroughRotation = currentClockRotation();
        scheduleAudioWindow();
      }
    }

    if (playing) updatePlayingStatus();
    else setPausedStatus(pausedStatusBase);
  });

  volumeInput?.addEventListener('input', () => {
    updateSoundControls();
    applyMasterGain();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) stop('Paused while the page is not visible.');
  });

  reducedMotion.addEventListener?.('change', () => {
    if (reducedMotion.matches && playing) {
      stop('Paused because reduced motion is enabled.');
    }
  });

  intersectionSchedule = buildIntersectionSchedule(sides);
  setInitialIntersection();
  updateSoundControls();
  setPausedStatus(pausedStatusBase);
  configureCanvas();
  draw();
  window.addEventListener('resize', () => {
    configureCanvas();
    draw();
  }, { passive: true });
})();
