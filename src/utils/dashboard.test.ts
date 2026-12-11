import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CLOCK_STYLE_CATALOG,
  CLOCK_STYLE_ORDER,
  computeClockAngles,
  computeRadialOrbitProgress,
  cycleClockStyle,
  formatClock,
  formatTimeInWords,
  getGreetingForHour,
  isValidClockStyle,
} from './clock';
import { extractHostname, getFaviconUrl, isLikelyUrl, normalizeUrl, resolveSearchAction } from './search';
import {
  createShortcutItem,
  removeShortcutItem,
  reorderShortcuts,
  updateShortcutItem,
  validateShortcutInput,
} from './shortcuts';
import { formatTemperature, isWeatherCacheFresh, mapWmoWeatherCode } from './weather';
import { isSupportedVideoFile, isVideoUrl } from './videoStorage';

test('clock formats 12-hour time, AM/PM, date, and dynamic greetings accurately', () => {
  const morning = new Date(2026, 11, 9, 9, 5, 7);
  const formattedMorning = formatClock(morning);
  assert.equal(formattedMorning.hours, '9');
  assert.equal(formattedMorning.minutes, '05');
  assert.equal(formattedMorning.seconds, '07');
  assert.equal(formattedMorning.period, 'AM');
  assert.equal(formattedMorning.dayName, 'Wednesday');
  assert.equal(formattedMorning.fullDate, 'December 9, 2026');
  assert.equal(formattedMorning.monthShort, 'DEC');
  assert.equal(formattedMorning.dayPadded, '09');
  assert.equal(formattedMorning.year, '2026');
  assert.equal(formattedMorning.greeting, 'Good morning');

  const midnight = new Date(2026, 11, 9, 0, 0, 0);
  assert.equal(formatClock(midnight).hours, '12');
  assert.equal(formatClock(midnight).period, 'AM');

  const noon = new Date(2026, 11, 9, 12, 30, 0);
  assert.equal(formatClock(noon).hours, '12');
  assert.equal(formatClock(noon).period, 'PM');

  assert.equal(getGreetingForHour(14, 'Priyanshu'), 'Good afternoon, Priyanshu');
  assert.equal(getGreetingForHour(19, '  Alex  '), 'Good evening, Alex');
  assert.equal(getGreetingForHour(23), 'Good night');

  const threeOClock = computeClockAngles(3, 0, 0);
  assert.equal(threeOClock.hourDeg, 90);
  assert.equal(threeOClock.minuteDeg, 0);
  assert.equal(threeOClock.secondDeg, 0);
  assert.equal(threeOClock.secondProgress, 0);

  const halfPastTwelve = computeClockAngles(12, 30, 30);
  assert.equal(halfPastTwelve.hourDeg, 15);
  assert.equal(halfPastTwelve.minuteDeg, 183);
  assert.equal(halfPastTwelve.secondDeg, 180);
  assert.equal(halfPastTwelve.secondProgress, 0.5);

  assert.equal(CLOCK_STYLE_CATALOG.length, 10);
  assert.equal(isValidClockStyle('classic-minimal'), true);
  assert.equal(isValidClockStyle('word-clock'), true);
  assert.equal(isValidClockStyle('radial-orbit'), true);
  assert.equal(isValidClockStyle('day-arc'), true);
  assert.equal(isValidClockStyle('nonexistent'), false);

  assert.equal(cycleClockStyle('flip-glass', CLOCK_STYLE_ORDER), 'orbital-analog');
  assert.equal(cycleClockStyle('editorial-sweep', CLOCK_STYLE_ORDER), 'classic-minimal');
  assert.equal(cycleClockStyle('day-arc', CLOCK_STYLE_ORDER), 'flip-glass');

  assert.deepEqual(formatTimeInWords(12, 0), { headline: 'Twelve', accentWord: "o'clock" });
  assert.deepEqual(formatTimeInWords(3, 15), { headline: 'Quarter past', accentWord: 'three' });
  assert.deepEqual(formatTimeInWords(3, 30), { headline: 'Half past', accentWord: 'three' });
  assert.deepEqual(formatTimeInWords(3, 45), { headline: 'Quarter to', accentWord: 'four' });
  assert.deepEqual(formatTimeInWords(11, 42), { headline: 'Eleven', accentWord: 'forty-two' });

  const orbit = computeRadialOrbitProgress(6, 30, 15);
  assert.equal(orbit.secondProgress, 0.25);
  assert.ok(orbit.minuteProgress > 0.5 && orbit.minuteProgress < 0.51);
  assert.ok(orbit.hourProgress > 0.54 && orbit.hourProgress < 0.55);
});

test('search resolves direct URLs vs Google web search queries properly', () => {
  assert.equal(resolveSearchAction('   '), null);

  assert.equal(isLikelyUrl('github.com'), true);
  assert.equal(isLikelyUrl('https://www.amazon.in/dp/123'), true);
  assert.equal(isLikelyUrl('localhost:3000'), true);
  assert.equal(isLikelyUrl('how to build chrome extension'), false);

  const direct = resolveSearchAction('youtube.com');
  assert.deepEqual(direct, {
    kind: 'url',
    targetUrl: 'https://youtube.com',
    displayHost: 'youtube.com',
  });

  const query = resolveSearchAction('midnight city wallpaper 4k');
  assert.deepEqual(query, {
    kind: 'search',
    targetUrl: 'https://www.google.com/search?q=midnight%20city%20wallpaper%204k',
  });

  assert.equal(normalizeUrl('chatgpt.com'), 'https://chatgpt.com');
  assert.equal(extractHostname('https://www.amazon.in/gp/cart'), 'amazon.in');
  assert.equal(
    getFaviconUrl('https://www.youtube.com'),
    'https://www.google.com/s2/favicons?domain=www.youtube.com&sz=128',
  );
  assert.equal(getFaviconUrl(''), null);
});

test('shortcuts validation, CRUD, and drag-and-drop reordering work cleanly', () => {
  const emptyName = validateShortcutInput({ name: '  ', url: 'https://example.com' });
  assert.equal(emptyName.valid, false);
  assert.ok(emptyName.nameError);

  const invalidUrl = validateShortcutInput({ name: 'Mod', url: 'not a valid url' });
  assert.equal(invalidUrl.valid, false);
  assert.ok(invalidUrl.urlError);

  const valid = validateShortcutInput({ name: 'GitHub', url: 'github.com' });
  assert.equal(valid.valid, true);
  assert.equal(valid.normalizedUrl, 'https://github.com');

  const a = createShortcutItem({ name: 'Amazon', url: 'amazon.in' });
  const b = createShortcutItem({ name: 'ChatGPT', url: 'chatgpt.com' });
  const c = createShortcutItem({ name: 'YouTube', url: 'youtube.com' });

  const reordered = reorderShortcuts([a, b, c], c.id, a.id);
  assert.deepEqual(
    reordered.map((x) => x.name),
    ['YouTube', 'Amazon', 'ChatGPT'],
  );

  const updated = updateShortcutItem(reordered, b.id, { name: 'OpenAI ChatGPT' });
  assert.equal(updated.find((x) => x.id === b.id)?.name, 'OpenAI ChatGPT');

  const removed = removeShortcutItem(updated, a.id);
  assert.equal(removed.length, 2);
});

test('weather formatting, WMO condition mapping, and cache freshness checks work', () => {
  assert.equal(formatTemperature(20, 'C'), '20°C');
  assert.equal(formatTemperature(20, 'F'), '68°F');

  assert.deepEqual(mapWmoWeatherCode(0, true), { label: 'Clear sky', icon: 'clear-day' });
  assert.deepEqual(mapWmoWeatherCode(0, false), { label: 'Clear night', icon: 'clear-night' });
  assert.deepEqual(mapWmoWeatherCode(63, true), { label: 'Rain', icon: 'rain' });
  assert.deepEqual(mapWmoWeatherCode(95, false), { label: 'Thunderstorm', icon: 'storm' });

  const now = 1_700_000_000_000;
  assert.equal(
    isWeatherCacheFresh(
      {
        temperatureC: 18,
        apparentTemperatureC: 17,
        weatherCode: 1,
        isDay: false,
        windSpeedKmh: 8,
        humidity: 60,
        locationName: 'Tokyo',
        fetchedAt: now - 5 * 60 * 1000,
      },
      now,
    ),
    true,
  );
  assert.equal(
    isWeatherCacheFresh(
      {
        temperatureC: 18,
        apparentTemperatureC: 17,
        weatherCode: 1,
        isDay: false,
        windSpeedKmh: 8,
        humidity: 60,
        locationName: 'Tokyo',
        fetchedAt: now - 30 * 60 * 1000,
      },
      now,
    ),
    false,
  );
});

test('bundled default mode video wallpapers exist on disk and old background files are removed', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { BUNDLED_MODE_VIDEOS, getBundledSavedModeVideos } = await import('../data/bundledVideos');
  const { DEFAULT_BACKGROUNDS_BY_MODE, DEFAULT_SETTINGS } = await import('../data/defaults');

  assert.equal(DEFAULT_SETTINGS.clockStyle, 'classic-minimal');
  assert.equal(BUNDLED_MODE_VIDEOS.working.url, './backgrounds/working.mp4');
  assert.equal(BUNDLED_MODE_VIDEOS.gaming.url, './backgrounds/gaming.mp4');
  assert.equal(BUNDLED_MODE_VIDEOS.chill.url, './backgrounds/chill.mp4');

  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'public/backgrounds/working.mp4')), true);
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'public/backgrounds/gaming.mp4')), true);
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'public/backgrounds/chill.mp4')), true);

  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'src/components/LiveBackgroundCanvas.tsx')), false);
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'src/utils/liveScenes.ts')), false);

  const savedDefaults = getBundledSavedModeVideos();
  assert.equal(savedDefaults.working.customVideoUrl, './backgrounds/working.mp4');
  assert.equal(savedDefaults.gaming.customVideoUrl, './backgrounds/gaming.mp4');
  assert.equal(savedDefaults.chill.customVideoUrl, './backgrounds/chill.mp4');

  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.working.mode, 'video');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.gaming.mode, 'video');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.chill.mode, 'video');
});

test('video background helpers detect supported video URLs and video files cleanly', () => {
  assert.equal(isVideoUrl('https://cdn.example.com/chill-loop.mp4?token=123'), true);
  assert.equal(isVideoUrl('https://cdn.example.com/lofi-rain.webm'), true);
  assert.equal(isVideoUrl('https://cdn.example.com/scene.MOV#t=0'), true);
  assert.equal(isVideoUrl('https://cdn.example.com/wallpaper.jpg'), false);
  assert.equal(isVideoUrl(''), false);

  assert.equal(isSupportedVideoFile({ type: 'video/mp4', name: 'chill.mp4' }), true);
  assert.equal(isSupportedVideoFile({ type: '', name: 'night.webm' }), true);
  assert.equal(isSupportedVideoFile({ type: 'image/png', name: 'pic.png' }), false);
});

test('browser detection, custom URL auto-detection, and multi-browser search routing work accurately', async () => {
  const {
    AUTO_SEARCH_ENGINE_ID,
    detectBrowserFromUrl,
    detectCurrentBrowser,
    resolveActiveSearchEngine,
  } = await import('./searchEngines');

  // Current browser detection across Chrome, Brave, Firefox, Edge, Opera, Safari
  assert.deepEqual(
    detectCurrentBrowser('Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36', false),
    { engineId: 'google', browserName: 'Chrome' },
  );
  assert.deepEqual(
    detectCurrentBrowser('Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36', true),
    { engineId: 'brave', browserName: 'Brave' },
  );
  assert.deepEqual(
    detectCurrentBrowser('Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0', false),
    { engineId: 'edge', browserName: 'Microsoft Edge' },
  );
  assert.deepEqual(
    detectCurrentBrowser('Mozilla/5.0 Gecko/20100101 Firefox/133.0', false),
    { engineId: 'firefox', browserName: 'Firefox' },
  );
  assert.deepEqual(
    detectCurrentBrowser('Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36 OPR/114.0.0.0', false),
    { engineId: 'opera', browserName: 'Opera' },
  );

  // Auto mode resolves to detected browser
  const autoBrave = resolveActiveSearchEngine(AUTO_SEARCH_ENGINE_ID, [], {
    engineId: 'brave',
    browserName: 'Brave',
  });
  assert.equal(autoBrave.isAuto, true);
  assert.equal(autoBrave.engine.id, 'brave');

  // Explicit selection overrides auto
  const explicitDdg = resolveActiveSearchEngine('duckduckgo', [], {
    engineId: 'google',
    browserName: 'Chrome',
  });
  assert.equal(explicitDdg.isAuto, false);
  assert.equal(explicitDdg.engine.id, 'duckduckgo');

  // Custom URL detection recognizes known providers and arbitrary URLs
  const startpage = detectBrowserFromUrl('https://www.startpage.com');
  assert.ok(startpage);
  assert.equal(startpage.name, 'Startpage');
  assert.equal(startpage.searchUrlTemplate, 'https://www.startpage.com/do/search?q={query}');
  assert.ok(startpage.faviconUrl?.includes('startpage.com'));

  const kagi = detectBrowserFromUrl('kagi.com');
  assert.ok(kagi);
  assert.equal(kagi.name, 'Kagi');
  assert.equal(kagi.searchUrlTemplate, 'https://kagi.com/search?q={query}');

  const pastedQueryUrl = detectBrowserFromUrl('https://search.example.org/find?q=hello');
  assert.ok(pastedQueryUrl);
  assert.equal(pastedQueryUrl.name, 'Example');
  assert.equal(pastedQueryUrl.searchUrlTemplate, 'https://search.example.org/find?q={query}');

  const invalid = detectBrowserFromUrl('not a link');
  assert.equal(invalid, null);

  // Multi-engine search resolution routes queries to selected engine while keeping direct URLs intact
  const braveQuery = resolveSearchAction('best sci fi movies', autoBrave.engine.searchUrlTemplate);
  assert.deepEqual(braveQuery, {
    kind: 'search',
    targetUrl: 'https://search.brave.com/search?q=best%20sci%20fi%20movies',
  });

  const ddgQuery = resolveSearchAction('privacy tips', explicitDdg.engine.searchUrlTemplate);
  assert.deepEqual(ddgQuery, {
    kind: 'search',
    targetUrl: 'https://duckduckgo.com/?q=privacy%20tips',
  });

  const directUrlWithBrave = resolveSearchAction('github.com', autoBrave.engine.searchUrlTemplate);
  assert.deepEqual(directUrlWithBrave, {
    kind: 'url',
    targetUrl: 'https://github.com',
    displayHost: 'github.com',
  });
});

test('AI launcher includes ChatGPT, Gemini, Perplexity, removes Perplexity from browser search, and auto-detects custom AI URLs', async () => {
  const { BUILT_IN_SEARCH_ENGINES } = await import('./searchEngines');
  const { BUILT_IN_AI_TOOLS, detectAiToolFromUrl } = await import('./aiTools');

  assert.equal(
    BUILT_IN_SEARCH_ENGINES.some((engine) => engine.id === 'perplexity'),
    false,
    'Perplexity should be removed from browser search dropdown',
  );

  const aiIds = BUILT_IN_AI_TOOLS.map((t) => t.id);
  assert.ok(aiIds.includes('chatgpt'));
  assert.ok(aiIds.includes('gemini'));
  assert.ok(aiIds.includes('perplexity'));
  assert.ok(aiIds.includes('claude'));

  const mistral = detectAiToolFromUrl('https://chat.mistral.ai');
  assert.ok(mistral);
  assert.equal(mistral.name, 'Mistral');
  assert.equal(mistral.url, 'https://chat.mistral.ai');

  const notebookLm = detectAiToolFromUrl('notebooklm.google.com');
  assert.ok(notebookLm);
  assert.equal(notebookLm.name, 'NotebookLM');

  const customDomain = detectAiToolFromUrl('my-agent.ai');
  assert.ok(customDomain);
  assert.equal(customDomain.name, 'My Agent');

  assert.equal(detectAiToolFromUrl('not a url'), null);
});

test('cute robot patrol planner picks bounded end-to-end targets and varied random pauses', async () => {
  const { pickNextRobotPause, pickNextRobotTarget } = await import('./robotPatrol');

  let seed = 0.13;
  const seededRng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  let x = 24;
  for (let i = 0; i < 12; i++) {
    const plan = pickNextRobotTarget(x, 16, 310, seededRng);
    assert.ok(plan.targetX >= 16 && plan.targetX <= 310);
    assert.ok(Math.abs(plan.targetX - x) >= 60, 'Robot should walk a noticeable distance');
    assert.equal(plan.facing, plan.targetX >= x ? 1 : -1);
    assert.ok(plan.speedPxPerSec >= 44 && plan.speedPxPerSec <= 76);

    const pause = pickNextRobotPause(seededRng);
    assert.ok(pause.durationMs >= 900 && pause.durationMs <= 2800);
    assert.ok(['wave', 'blink', 'look'].includes(pause.action));
    x = plan.targetX;
  }
});

test('screen widget helpers clamp coordinates, manage to-dos/habits, format pomodoro, and compute countdowns', async () => {
  const {
    WIDGET_CATALOG,
    clampWidgetPosition,
    computeCountdownParts,
    createHabitItem,
    createTodoItem,
    formatPomodoroTime,
    pickNextQuoteIndex,
    removeTodoItem,
    toggleTodoItem,
  } = await import('./widgets');

  assert.equal(WIDGET_CATALOG.length, 6);

  // Position clamping keeps dragged widgets safely inside screen bounds
  assert.deepEqual(clampWidgetPosition(-50, -20, 280, 220, 1440, 900), { x: 12, y: 12 });
  assert.deepEqual(clampWidgetPosition(2000, 1500, 280, 220, 1440, 900), { x: 1148, y: 748 });
  assert.deepEqual(clampWidgetPosition(320, 180, 280, 220, 1440, 900), { x: 320, y: 180 });

  // Todo CRUD
  assert.equal(createTodoItem('   '), null);
  const t1 = createTodoItem('Write release notes');
  assert.ok(t1);
  const toggled = toggleTodoItem([t1], t1.id);
  assert.equal(toggled[0].done, true);
  assert.equal(removeTodoItem(toggled, t1.id).length, 0);

  // Habit creation
  assert.equal(createHabitItem(''), null);
  assert.equal(createHabitItem('Meditate')?.label, 'Meditate');

  // Pomodoro formatting
  assert.equal(formatPomodoroTime(1500), '25:00');
  assert.equal(formatPomodoroTime(65), '01:05');
  assert.equal(formatPomodoroTime(-5), '00:00');

  // Countdown math
  const nowMs = new Date(2026, 11, 9, 12, 0, 0).getTime(); // Dec 9, 2026 12:00:00
  const cd = computeCountdownParts('2026-12-11', nowMs);
  assert.equal(cd.isPast, false);
  assert.equal(cd.days, 1);
  assert.equal(cd.hours, 12);
  assert.equal(cd.minutes, 0);
  assert.equal(computeCountdownParts('2020-01-01', nowMs).isPast, true);

  assert.equal(pickNextQuoteIndex(0), 1);
});

test('interface layout customization clamps offsets, scales, and widget widths accurately', async () => {
  const {
    INTERFACE_ELEMENT_IDS,
    clampElementOffset,
    clampElementScale,
    clampWidgetWidth,
    createDefaultInterfaceLayout,
    hasCustomInterfaceLayout,
    resolveShortcutsDockEdge,
  } = await import('./layoutCustomization');

  assert.equal(INTERFACE_ELEMENT_IDS.length, 8);
  assert.ok(INTERFACE_ELEMENT_IDS.includes('bookmarks'));
  assert.ok(INTERFACE_ELEMENT_IDS.includes('gamingNews'));
  const defaults = createDefaultInterfaceLayout();
  assert.equal(hasCustomInterfaceLayout(defaults), false);

  assert.equal(clampElementScale('clock', 0.2), 0.65);
  assert.equal(clampElementScale('clock', 3.5), 1.65);
  assert.equal(clampElementScale('bookmarks', 1.25), 1.25);
  assert.equal(clampElementScale('settingsButton', 1.35), 1.35);

  const clamped = clampElementOffset(
    -900,
    -900,
    { left: 500, top: 400, width: 200, height: 100 },
    1440,
    900,
  );
  assert.deepEqual(clamped, { dx: -492, dy: -392 });

  assert.equal(clampWidgetWidth(100), 220);
  assert.equal(clampWidgetWidth(700), 520);
  assert.equal(clampWidgetWidth(340), 340);

  const modified = {
    ...defaults,
    search: { dx: 40, dy: -20, scale: 1.15 },
  };
  assert.equal(hasCustomInterfaceLayout(modified), true);

  // 4-side edge detection for Shortcuts button docking
  assert.equal(resolveShortcutsDockEdge(36, 450, 1440, 900), 'left');
  assert.equal(resolveShortcutsDockEdge(1400, 450, 1440, 900), 'right');
  assert.equal(resolveShortcutsDockEdge(1400, 40, 1440, 900), 'right');
  assert.equal(resolveShortcutsDockEdge(1400, 860, 1440, 900), 'right');
  assert.equal(resolveShortcutsDockEdge(720, 32, 1440, 900), 'top');
  assert.equal(resolveShortcutsDockEdge(720, 865, 1440, 900), 'bottom');

  // Uploaded mode videos auto-promote into default savedModeVideos on hydration
  const {
    isTemporaryUploadedBackground,
    resolveBackgroundAfterRemovingUpload,
    resolveSavedModeVideos,
  } = await import('./videoStorage');
  const promoted = resolveSavedModeVideos({
    working: {
      mode: 'video',
      customVideoId: 'video-working-1',
      customVideoName: 'focus-loop.mp4',
      brightness: 100,
      blur: 0,
      overlayOpacity: 24,
    },
    gaming: {
      mode: 'video',
      customVideoId: 'video-gaming-2',
      customVideoName: 'racing-cockpit.mp4',
      brightness: 100,
      blur: 0,
      overlayOpacity: 24,
    },
    chill: {
      mode: 'video',
      customVideoId: 'video-chill-3',
      customVideoName: 'rain-lofi.mp4',
      brightness: 100,
      blur: 0,
      overlayOpacity: 24,
    },
  });
  assert.equal(promoted.working?.customVideoId, 'video-working-1');
  assert.equal(promoted.gaming?.customVideoName, 'racing-cockpit.mp4');
  assert.equal(promoted.chill?.customVideoId, 'video-chill-3');

  // Protected default mode videos are NOT flagged as temporary uploads
  assert.equal(
    isTemporaryUploadedBackground(
      {
        mode: 'video',
        customVideoId: 'video-working-1',
        brightness: 100,
        blur: 0,
        overlayOpacity: 24,
      },
      promoted,
    ),
    false,
  );

  // Extra temporary uploaded video IS removable and restores that mode's default video
  assert.equal(
    isTemporaryUploadedBackground(
      {
        mode: 'video',
        customVideoId: 'temp-video-working-99',
        brightness: 100,
        blur: 0,
        overlayOpacity: 24,
      },
      promoted,
    ),
    true,
  );
  const restored = resolveBackgroundAfterRemovingUpload('working', promoted);
  assert.equal(restored.mode, 'video');
  assert.equal(restored.customVideoId, 'video-working-1');
  assert.equal(restored.customVideoName, 'focus-loop.mp4');

  // IndexedDB recovery heals stale/missing Working & Chill keys while preserving valid Gaming key
  const { matchRecoveredModeVideoKeys } = await import('./videoStorage');
  const recovery = matchRecoveredModeVideoKeys(
    ['video-gaming-200', 'temp-video-working-300', 'legacy-video-1734500000'],
    {
      working: { customVideoId: 'video-working-deleted', customVideoName: 'old.mp4' },
      gaming: { customVideoId: 'video-gaming-200', customVideoName: 'game.mp4' },
    },
  );
  assert.equal(recovery.recovered.working?.customVideoId, 'temp-video-working-300');
  assert.equal(recovery.recovered.chill?.customVideoId, 'legacy-video-1734500000');
  assert.equal(recovery.recovered.gaming, undefined);
  assert.deepEqual(recovery.deadModes, []);

  // When a mode's blob was permanently deleted from IndexedDB, it is reported in deadModes so stale pointers are cleaned
  const partialRecovery = matchRecoveredModeVideoKeys(
    ['video-gaming-200'],
    {
      gaming: { customVideoId: 'video-gaming-200', customVideoName: 'game.mp4' },
    },
    {
      working: {
        mode: 'video',
        customVideoId: 'video-working-erased',
        brightness: 100,
        blur: 0,
        overlayOpacity: 24,
      },
      gaming: {
        mode: 'video',
        customVideoId: 'video-gaming-200',
        brightness: 100,
        blur: 0,
        overlayOpacity: 24,
      },
      chill: {
        mode: 'video',
        customVideoUrl: './backgrounds/chill.mp4',
        brightness: 100,
        blur: 0,
        overlayOpacity: 24,
      },
    },
  );
  assert.deepEqual(partialRecovery.deadModes, ['working']);

  // Custom uploaded image on Chill mode also auto-promotes into protected default savedModeVideos
  const promotedWithImage = resolveSavedModeVideos({
    working: {
      mode: 'video',
      customVideoUrl: './backgrounds/working.mp4',
      brightness: 100,
      blur: 0,
      overlayOpacity: 24,
    },
    gaming: {
      mode: 'video',
      customVideoId: 'video-gaming-2',
      brightness: 100,
      blur: 0,
      overlayOpacity: 24,
    },
    chill: {
      mode: 'custom',
      customImageDataUrl: 'data:image/jpeg;base64,chill-img',
      brightness: 100,
      blur: 0,
      overlayOpacity: 24,
    },
  });
  assert.equal(promotedWithImage.chill?.customImageDataUrl, 'data:image/jpeg;base64,chill-img');
  assert.equal(
    isTemporaryUploadedBackground(
      {
        mode: 'custom',
        customImageDataUrl: 'data:image/jpeg;base64,chill-img',
        brightness: 100,
        blur: 0,
        overlayOpacity: 24,
      },
      promotedWithImage,
    ),
    false,
  );
  const restoredChill = resolveBackgroundAfterRemovingUpload('chill', promotedWithImage);
  assert.equal(restoredChill.mode, 'custom');
  assert.equal(restoredChill.customImageDataUrl, 'data:image/jpeg;base64,chill-img');

  const { isProtectedDefaultVideoId } = await import('./videoStorage');
  assert.equal(isProtectedDefaultVideoId('video-working-1', promoted), true);

  // Verify old static wallpaper images are deleted from codebase and all 3 modes default to their bundled MP4 videos
  const fs = await import('node:fs');
  const path = await import('node:path');
  const imagesDir = path.resolve(process.cwd(), 'src/assets/images');
  const remainingImages = fs.existsSync(imagesDir) ? fs.readdirSync(imagesDir) : [];
  assert.equal(remainingImages.length, 0);

  const { DEFAULT_BACKGROUNDS_BY_MODE } = await import('../data/defaults');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.working.mode, 'video');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.working.customVideoUrl, './backgrounds/working.mp4');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.gaming.mode, 'video');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.gaming.customVideoUrl, './backgrounds/gaming.mp4');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.chill.mode, 'video');
  assert.equal(DEFAULT_BACKGROUNDS_BY_MODE.chill.customVideoUrl, './backgrounds/chill.mp4');

  // Verify legacy stored preset/live backgrounds migrate cleanly to the 3 default mode videos
  const { mergeDashboardState } = await import('./storage');
  const migrated = mergeDashboardState({
    settings: {
      backgroundsByMode: {
        working: { mode: 'preset' as unknown as 'video', brightness: 92, blur: 0, overlayOpacity: 24 },
        gaming: { mode: 'live' as unknown as 'video', brightness: 92, blur: 0, overlayOpacity: 24 },
        chill: { mode: 'live' as unknown as 'video', brightness: 92, blur: 0, overlayOpacity: 24 },
      },
    } as never,
  });
  assert.equal(migrated.settings.backgroundsByMode.working.mode, 'video');
  assert.equal(migrated.settings.backgroundsByMode.working.customVideoUrl, './backgrounds/working.mp4');
  assert.equal(migrated.settings.backgroundsByMode.gaming.mode, 'video');
  assert.equal(migrated.settings.backgroundsByMode.gaming.customVideoUrl, './backgrounds/gaming.mp4');
  assert.equal(migrated.settings.backgroundsByMode.chill.mode, 'video');
  assert.equal(migrated.settings.backgroundsByMode.chill.customVideoUrl, './backgrounds/chill.mp4');

  // Verify bundled mode video map resolver maps working/gaming/chill video files cleanly
  const { resolveBundledModeVideosFromMap } = await import('../data/bundledVideos');
  const bundled = resolveBundledModeVideosFromMap({
    '../assets/backgrounds/working.mp4': './assets/working-abc.mp4',
    '../assets/backgrounds/gaming.webm': './assets/gaming-def.webm',
    '../assets/backgrounds/chill.mov': './assets/chill-ghi.mov',
    '../assets/backgrounds/ignore.txt': 'ignored',
  });
  assert.deepEqual(bundled, {
    working: { url: './assets/working-abc.mp4', name: 'working.mp4' },
    gaming: { url: './assets/gaming-def.webm', name: 'gaming.webm' },
    chill: { url: './assets/chill-ghi.mov', name: 'chill.mov' },
  });
  assert.equal(isProtectedDefaultVideoId('video-gaming-2', promoted), true);
  assert.equal(isProtectedDefaultVideoId('video-chill-3', promoted), true);
  assert.equal(isProtectedDefaultVideoId('temp-video-working-99', promoted), false);
});

test('mode theme colors default Working to light-dark black and support independent per-mode and clock color overrides', async () => {
  const {
    getContrastTextHex,
    isDarkAccentColor,
    normalizeHexColor,
    resolveClockTheme,
    resolveModeTheme,
  } = await import('./modeTheme');

  // Working defaults to light-dark black (#222226), Gaming to red (#ef4444), Chill to blue (#60a5fa)
  assert.equal(resolveModeTheme('working').accentHex, '#222226');
  assert.equal(isDarkAccentColor(resolveModeTheme('working').accentHex), true);
  assert.equal(resolveModeTheme('gaming').accentHex, '#ef4444');
  assert.equal(isDarkAccentColor('#ef4444'), false);
  assert.equal(resolveModeTheme('chill').accentHex, '#60a5fa');

  // Changing Working mode color to yellow updates logo/PM/date/accents
  const yellowWorking = resolveModeTheme('working', { working: '#facc15' });
  assert.equal(yellowWorking.accentHex, '#facc15');
  assert.equal(resolveClockTheme('working', { working: '#facc15' }).accentHex, '#facc15');

  // Independent clock color override (e.g. Gaming mode stays red, clock becomes green)
  assert.equal(resolveModeTheme('gaming', undefined).accentHex, '#ef4444');
  assert.equal(
    resolveClockTheme('gaming', undefined, { gaming: '#34d399' }).accentHex,
    '#34d399',
  );

  // Contrast helper picks legible foreground text
  assert.equal(getContrastTextHex('#222226'), '#ffffff');
  assert.equal(getContrastTextHex('#facc15'), '#000000');
  assert.equal(normalizeHexColor('#ABC'), '#aabbcc');
  assert.equal(normalizeHexColor('invalid'), null);
});

test('shortcut pinning maintains exact FIFO pin sequence with unlimited pins and clean unpinning', async () => {
  const { isShortcutPinned, reorderShortcuts, toggleShortcutPin } = await import('./shortcuts');

  const initial = [
    { id: 's1', name: 'ChatGPT', url: 'https://chatgpt.com' },
    { id: 's2', name: 'Gmail', url: 'https://mail.google.com' },
    { id: 's3', name: 'GitHub', url: 'https://github.com' },
    { id: 's4', name: 'Notion', url: 'https://notion.so' },
    { id: 's5', name: 'Amazon', url: 'https://amazon.in' },
  ];

  // Zero pinned initially
  assert.equal(initial.filter(isShortcutPinned).length, 0);

  // Pin s4 (Notion) first -> must move to 1st (index 0)
  const pin1 = toggleShortcutPin(initial, 's4');
  assert.deepEqual(
    pin1.map((s) => s.id),
    ['s4', 's1', 's2', 's3', 's5'],
  );
  assert.equal(isShortcutPinned(pin1[0]), true);

  // Pin s2 (Gmail) second -> must appear 2nd (index 1), after Notion!
  const pin2 = toggleShortcutPin(pin1, 's2');
  assert.deepEqual(
    pin2.map((s) => s.id),
    ['s4', 's2', 's1', 's3', 's5'],
  );

  // Pin s5 (Amazon) third -> must appear 3rd (index 2)
  const pin3 = toggleShortcutPin(pin2, 's5');
  assert.deepEqual(
    pin3.map((s) => s.id),
    ['s4', 's2', 's5', 's1', 's3'],
  );

  // Pin remaining items -> unlimited pinning works
  const pinAll = toggleShortcutPin(toggleShortcutPin(pin3, 's3'), 's1');
  assert.deepEqual(
    pinAll.map((s) => s.id),
    ['s4', 's2', 's5', 's3', 's1'],
  );
  assert.equal(pinAll.filter(isShortcutPinned).length, 5);

  // Unpin first item (s4) -> s2 moves to 1st, s5 moves to 2nd, s4 returns to unpinned tail
  const unpinFirst = toggleShortcutPin(pin3, 's4');
  assert.deepEqual(
    unpinFirst.map((s) => s.id),
    ['s2', 's5', 's4', 's1', 's3'],
  );
  assert.equal(isShortcutPinned(unpinFirst[0]), true);
  assert.equal(isShortcutPinned(unpinFirst[1]), true);
  assert.equal(isShortcutPinned(unpinFirst[2]), false);

  // Reordering within pinned items preserves pinned separation
  const reorderedPinned = reorderShortcuts(unpinFirst, 's5', 's2');
  assert.deepEqual(
    reorderedPinned.map((s) => s.id),
    ['s5', 's2', 's4', 's1', 's3'],
  );
});

test('draggable interface elements and floating widgets maintain independent positions per workspace mode', async () => {
  const {
    createDefaultInterfaceLayoutsByMode,
    hasCustomInterfaceLayout,
    resetModeInterfaceLayout,
    updateModeElementTransform,
  } = await import('./layoutCustomization');
  const {
    createDefaultWidgetsByMode,
    resetModeWidgetPositions,
    updateModeWidgetPlacement,
  } = await import('./widgets');

  // 1. Interface layouts (search bar, clock, etc.) are isolated per mode
  const initialLayouts = createDefaultInterfaceLayoutsByMode();
  assert.equal(hasCustomInterfaceLayout(initialLayouts.working), false);
  assert.equal(hasCustomInterfaceLayout(initialLayouts.gaming), false);
  assert.equal(hasCustomInterfaceLayout(initialLayouts.chill), false);

  const afterWorkingMove = updateModeElementTransform(initialLayouts, 'working', 'search', {
    dx: 220,
    dy: -110,
    scale: 1.15,
  });
  assert.deepEqual(afterWorkingMove.working.search, { dx: 220, dy: -110, scale: 1.15 });
  assert.deepEqual(afterWorkingMove.gaming.search, { dx: 0, dy: 0, scale: 1 });
  assert.deepEqual(afterWorkingMove.chill.search, { dx: 0, dy: 0, scale: 1 });

  const afterGamingMove = updateModeElementTransform(afterWorkingMove, 'gaming', 'search', {
    dx: -180,
    dy: 140,
    scale: 0.9,
  });
  assert.deepEqual(afterGamingMove.working.search, { dx: 220, dy: -110, scale: 1.15 });
  assert.deepEqual(afterGamingMove.gaming.search, { dx: -180, dy: 140, scale: 0.9 });
  assert.deepEqual(afterGamingMove.chill.search, { dx: 0, dy: 0, scale: 1 });

  // Resetting Working mode layout does NOT reset Gaming mode layout
  const afterWorkingReset = resetModeInterfaceLayout(afterGamingMove, 'working');
  assert.equal(hasCustomInterfaceLayout(afterWorkingReset.working), false);
  assert.deepEqual(afterWorkingReset.gaming.search, { dx: -180, dy: 140, scale: 0.9 });

  // 2. Floating widget placements (enabled, x, y, width) are isolated per mode
  const initialWidgets = createDefaultWidgetsByMode();
  const afterWorkWidget = updateModeWidgetPlacement(initialWidgets, 'working', 'notepad', {
    enabled: true,
    x: 150,
    y: 210,
    width: 320,
  });
  assert.equal(afterWorkWidget.working.notepad.enabled, true);
  assert.equal(afterWorkWidget.working.notepad.x, 150);
  assert.equal(afterWorkWidget.gaming.notepad.enabled, false);
  assert.equal(afterWorkWidget.gaming.notepad.x, 96);

  const afterGameWidget = updateModeWidgetPlacement(afterWorkWidget, 'gaming', 'notepad', {
    enabled: true,
    x: 920,
    y: 440,
  });
  assert.equal(afterGameWidget.working.notepad.x, 150);
  assert.equal(afterGameWidget.gaming.notepad.x, 920);
  assert.equal(afterGameWidget.chill.notepad.enabled, false);

  // Resetting Gaming widget positions preserves Working widget positions
  const afterGameWidgetReset = resetModeWidgetPositions(afterGameWidget, 'gaming');
  assert.equal(afterGameWidgetReset.gaming.notepad.x, 96);
  assert.equal(afterGameWidgetReset.working.notepad.x, 150);
  assert.equal(afterGameWidgetReset.working.notepad.width, 320);
});

test('gaming news parser extracts real images, longer summaries, categories, blocks unsafe URLs, and invalidates cache on new day', async () => {
  const {
    buildFeedSummary,
    buildOneLinerSummary,
    classifyGamingCategory,
    formatRelativeNewsTime,
    mergeAndRankGamingNews,
    parseRssFeedXml,
    sanitizeExternalHttpUrl,
  } = await import('./gamingNewsParser');
  const { isGamingNewsCacheFresh } = await import('./gamingNews');

  // Safe URL enforcement blocks javascript: and data: links
  assert.equal(sanitizeExternalHttpUrl('https://www.ign.com/articles/gta-6'), 'https://www.ign.com/articles/gta-6');
  assert.equal(sanitizeExternalHttpUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalHttpUrl('data:text/html,<script>alert(1)</script>'), null);

  // RSS 2.0 parsing with CDATA, media:content image, HTML stripping, and script removal
  const sampleRss = `
    <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
      <channel>
        <item>
          <title><![CDATA[Elden Ring Nightreign Launch Trailer Reveals Co-op Boss Rush &amp; Release Date]]></title>
          <link>https://www.ign.com/articles/elden-ring-nightreign-launch</link>
          <pubDate>Thu, 10 Dec 2026 05:30:00 GMT</pubDate>
          <description><![CDATA[<p>FromSoftware has dropped a new launch trailer detailing three-player co-op expeditions, dynamic nightfall bosses, and console preload times. <script>evil()</script> Players can dive into the standalone experience across PC, PS5, and Xbox Series X|S starting this Friday.</p>]]></description>
          <media:content url="https://assets-prd.ignimgs.com/2026/12/nightreign-hero.jpg" medium="image" width="1280" />
        </item>
        <item>
          <title>Unsafe Item</title>
          <link>javascript:alert(1)</link>
          <description>Should be skipped</description>
        </item>
      </channel>
    </rss>
  `;

  const parsedIgn = parseRssFeedXml(sampleRss, 'IGN', 'launches');
  assert.equal(parsedIgn.length, 1);
  assert.equal(
    parsedIgn[0].title,
    'Elden Ring Nightreign Launch Trailer Reveals Co-op Boss Rush & Release Date',
  );
  assert.equal(parsedIgn[0].imageUrl, 'https://assets-prd.ignimgs.com/2026/12/nightreign-hero.jpg');
  assert.equal(parsedIgn[0].category, 'launches');
  assert.ok(!parsedIgn[0].summary.includes('<script>'));
  assert.ok(!parsedIgn[0].summary.includes('evil()'));
  assert.ok(
    parsedIgn[0].summary.length > parsedIgn[0].oneLiner.length,
    'Feed summary should be richer and longer than the one-liner ticker',
  );

  // Atom feed parsing with inline img extraction & creator classification
  const sampleAtom = `
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>Top Twitch Streamer Breaks Charity Speedrun Record Live on Air</title>
        <link rel="alternate" href="https://www.dexerto.com/gaming/streamer-speedrun-record/" />
        <updated>2026-12-10T05:45:00Z</updated>
        <content type="html">&lt;img src="https://cdn.dexerto.com/wp-content/uploads/speedrun.jpg" /&gt;&lt;p&gt;Over 180,000 viewers watched the marathon broadcast raise $400,000 for children&apos;s hospitals while shaving forty seconds off the world record.&lt;/p&gt;</content>
      </entry>
    </feed>
  `;
  const parsedDexerto = parseRssFeedXml(sampleAtom, 'Dexerto', 'creators');
  assert.equal(parsedDexerto.length, 1);
  assert.equal(parsedDexerto[0].category, 'creators');
  assert.equal(parsedDexerto[0].imageUrl, 'https://cdn.dexerto.com/wp-content/uploads/speedrun.jpg');

  // Classification covers events and industry too
  assert.equal(classifyGamingCategory('The Game Awards 2026 Showcase Schedule Confirmed', ''), 'events');
  assert.equal(classifyGamingCategory('Nvidia Reveals Next-Gen RTX GPU Architecture', ''), 'industry');

  // Deduplication and source interleaving
  const merged = mergeAndRankGamingNews([parsedIgn, parsedDexerto, parsedIgn]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].source, 'Dexerto');
  assert.equal(merged[1].source, 'IGN');

  // One-liner truncation and summary formatting
  assert.ok(buildOneLinerSummary('A'.repeat(160)).length <= 109);
  assert.ok(buildFeedSummary('', 'Short Title').includes('Short Title'));

  // Relative timestamp formatting
  const baseMs = Date.parse('2026-12-10T06:00:00Z');
  assert.equal(formatRelativeNewsTime('2026-12-10T05:59:30Z', baseMs), 'Just now');
  assert.equal(formatRelativeNewsTime('2026-12-10T05:35:00Z', baseMs), '25m ago');
  assert.equal(formatRelativeNewsTime('2026-12-10T03:00:00Z', baseMs), '3h ago');

  // Daily + 15-minute cache freshness
  assert.equal(
    isGamingNewsCacheFresh(
      { items: merged, fetchedAt: '2026-12-10T05:52:00Z', sources: ['IGN'] },
      baseMs,
    ),
    true,
  );
  assert.equal(
    isGamingNewsCacheFresh(
      { items: merged, fetchedAt: '2026-12-09T23:55:00Z', sources: ['IGN'] },
      Date.parse('2026-12-10T00:02:00Z'),
    ),
    false,
    'Cache must refresh automatically when a new calendar day starts',
  );
});

test('locking layout & widgets across modes syncs draggable positions and added widgets like To-Do across Working, Gaming, and Chill', async () => {
  const {
    createDefaultInterfaceLayoutsByMode,
    resetModeInterfaceLayout,
    syncInterfaceLayoutsFromMode,
    updateModeElementTransform,
  } = await import('./layoutCustomization');
  const {
    createDefaultWidgetsByMode,
    resetModeWidgetPositions,
    syncWidgetsFromMode,
    updateModeWidgetPlacement,
  } = await import('./widgets');

  // Start with custom search bar & enabled To-Do widget in Working mode only
  const layouts0 = updateModeElementTransform(
    createDefaultInterfaceLayoutsByMode(),
    'working',
    'search',
    { dx: 120, dy: -60, scale: 1.1 },
    false,
  );
  const widgets0 = updateModeWidgetPlacement(
    createDefaultWidgetsByMode(),
    'working',
    'todo',
    { enabled: true, x: 240, y: 180, width: 310 },
    false,
  );
  assert.equal(widgets0.gaming.todo.enabled, false);
  assert.deepEqual(layouts0.gaming.search, { dx: 0, dy: 0, scale: 1 });

  // Turning Lock ON copies active mode (Working) into Gaming and Chill immediately
  const syncedLayouts = syncInterfaceLayoutsFromMode(layouts0, 'working');
  const syncedWidgets = syncWidgetsFromMode(widgets0, 'working');
  assert.deepEqual(syncedLayouts.gaming.search, { dx: 120, dy: -60, scale: 1.1 });
  assert.deepEqual(syncedLayouts.chill.search, { dx: 120, dy: -60, scale: 1.1 });
  assert.equal(syncedWidgets.gaming.todo.enabled, true);
  assert.equal(syncedWidgets.gaming.todo.x, 240);
  assert.equal(syncedWidgets.chill.todo.enabled, true);
  assert.equal(syncedWidgets.chill.todo.x, 240);

  // Moving clock or To-Do while locked updates all 3 modes simultaneously
  const movedClockSynced = updateModeElementTransform(
    syncedLayouts,
    'gaming',
    'clock',
    { dx: -90, dy: 50, scale: 0.95 },
    true,
  );
  assert.deepEqual(movedClockSynced.working.clock, { dx: -90, dy: 50, scale: 0.95 });
  assert.deepEqual(movedClockSynced.gaming.clock, { dx: -90, dy: 50, scale: 0.95 });
  assert.deepEqual(movedClockSynced.chill.clock, { dx: -90, dy: 50, scale: 0.95 });

  const movedTodoSynced = updateModeWidgetPlacement(
    syncedWidgets,
    'chill',
    'todo',
    { x: 520, y: 300 },
    true,
  );
  assert.equal(movedTodoSynced.working.todo.x, 520);
  assert.equal(movedTodoSynced.gaming.todo.x, 520);
  assert.equal(movedTodoSynced.chill.todo.x, 520);
  assert.equal(movedTodoSynced.working.todo.enabled, true);
  assert.equal(movedTodoSynced.gaming.todo.enabled, true);

  // Adding Notepad while locked makes it appear in all 3 modes
  const addedNotepadSynced = updateModeWidgetPlacement(
    movedTodoSynced,
    'gaming',
    'notepad',
    { enabled: true },
    true,
  );
  assert.equal(addedNotepadSynced.working.notepad.enabled, true);
  assert.equal(addedNotepadSynced.gaming.notepad.enabled, true);
  assert.equal(addedNotepadSynced.chill.notepad.enabled, true);

  // Resetting while locked resets all 3 modes together
  const resetSyncedLayouts = resetModeInterfaceLayout(movedClockSynced, 'gaming', true);
  assert.deepEqual(resetSyncedLayouts.working.clock, { dx: 0, dy: 0, scale: 1 });
  assert.deepEqual(resetSyncedLayouts.chill.search, { dx: 0, dy: 0, scale: 1 });

  const resetSyncedWidgets = resetModeWidgetPositions(addedNotepadSynced, 'chill', true);
  assert.equal(resetSyncedWidgets.working.todo.x, 1090);
  assert.equal(resetSyncedWidgets.gaming.todo.x, 1090);
  assert.equal(resetSyncedWidgets.chill.todo.x, 1090);
  assert.equal(resetSyncedWidgets.working.todo.enabled, true);

  // Turning Lock OFF restores independent edits per mode
  const independentAgain = updateModeWidgetPlacement(
    addedNotepadSynced,
    'gaming',
    'todo',
    { enabled: false },
    false,
  );
  assert.equal(independentAgain.gaming.todo.enabled, false);
  assert.equal(independentAgain.working.todo.enabled, true);
  assert.equal(independentAgain.chill.todo.enabled, true);
});

test('animated search bar placeholder formats Hi Boss prefix and cycles per-mode words letter by letter with backspace loop', async () => {
  const {
    createInitialTypewriterState,
    formatSearchPrefix,
    getModeSearchWords,
    getTypewriterWordText,
    stepTypewriterState,
  } = await import('./searchPlaceholder');

  assert.equal(formatSearchPrefix(), 'Hi Boss, Search for ');
  assert.equal(formatSearchPrefix('   '), 'Hi Boss, Search for ');
  assert.equal(formatSearchPrefix('Priyanshu'), 'Hi Priyanshu, Search for ');

  const gamingWords = getModeSearchWords('gaming');
  const chillWords = getModeSearchWords('chill');
  const workingWords = getModeSearchWords('working');

  assert.equal(gamingWords.length, 5);
  assert.deepEqual(gamingWords.slice(0, 3), ['Steam', 'COD', 'Valorant']);
  assert.equal(chillWords.length, 5);
  assert.deepEqual(chillWords.slice(0, 2), ['Movies', 'Songs']);
  assert.equal(workingWords.length, 5);
  assert.deepEqual(workingWords.slice(0, 2), ['Notes', 'GitHub']);

  // Walk through full typing + holding + backspacing + gap for "Steam" -> "COD"
  let state = createInitialTypewriterState();
  assert.equal(getTypewriterWordText(gamingWords, state), '');

  const typedSeq: string[] = [];
  for (let i = 0; i < 5; i += 1) {
    state = stepTypewriterState(gamingWords, state);
    typedSeq.push(getTypewriterWordText(gamingWords, state));
  }
  assert.deepEqual(typedSeq, ['S', 'St', 'Ste', 'Stea', 'Steam']);
  assert.equal(state.phase, 'holding');

  // Hold -> switch to deleting
  state = stepTypewriterState(gamingWords, state);
  assert.equal(state.phase, 'deleting');
  assert.equal(getTypewriterWordText(gamingWords, state), 'Steam');

  // Delete letter by letter
  const deletedSeq: string[] = [];
  for (let i = 0; i < 5; i += 1) {
    state = stepTypewriterState(gamingWords, state);
    deletedSeq.push(getTypewriterWordText(gamingWords, state));
  }
  assert.deepEqual(deletedSeq, ['Stea', 'Ste', 'St', 'S', '']);
  assert.equal(state.phase, 'gap');

  // Gap -> advances to next word ("COD")
  state = stepTypewriterState(gamingWords, state);
  assert.equal(state.wordIndex, 1);
  assert.equal(state.phase, 'typing');
  state = stepTypewriterState(gamingWords, state);
  assert.equal(getTypewriterWordText(gamingWords, state), 'C');

  // Verify wrap-around from the last word back to index 0 ("Steam")
  const wrapped = stepTypewriterState(gamingWords, {
    wordIndex: gamingWords.length - 1,
    charCount: 0,
    phase: 'gap',
  });
  assert.equal(wrapped.wordIndex, 0);
  assert.equal(wrapped.phase, 'typing');

  // Verify Image to 3D (working) and Mod, Online Games, DeadShot (gaming) are pruned cleanly
  const { pruneRemovedDefaultShortcuts } = await import('./shortcuts');

  const prunedWorking = pruneRemovedDefaultShortcuts([
    { id: 'work-image-to-3d', name: 'Image to 3D', url: '', glyph: 'box', accent: '#818cf8' },
    { id: 'work-github', name: 'GitHub', url: 'https://github.com', glyph: 'code', accent: '#cbd5e1' },
  ]);
  const prunedGaming = pruneRemovedDefaultShortcuts([
    { id: 'game-deadshot', name: 'DeadShot', url: '', glyph: 'crosshair', accent: '#94a3b8' },
    { id: 'game-online-games', name: 'Online Games', url: '', glyph: 'gamepad', accent: '#60a5fa' },
    { id: 'game-mod', name: 'Mod', url: '', glyph: 'wrench', accent: '#f43f5e' },
    { id: 'game-steam', name: 'Steam', url: 'https://store.steampowered.com', glyph: 'gamepad', accent: '#38bdf8' },
  ]);

  const prunedWorkingExtra = pruneRemovedDefaultShortcuts([
    { id: 'work-ai-ppt', name: 'AI PPT', url: '', glyph: 'presentation', accent: '#a78bfa' },
    { id: 'work-i-am-neo', name: 'I am Neo', url: '', glyph: 'graduation', accent: '#e2e8f0' },
    { id: 'work-github', name: 'GitHub', url: 'https://github.com', glyph: 'code', accent: '#cbd5e1' },
  ]);

  const { DEFAULT_SHORTCUTS_BY_MODE } = await import('../data/defaults');
  assert.equal(
    DEFAULT_SHORTCUTS_BY_MODE.working.some(
      (s) => s.id === 'work-ai-ppt' || s.id === 'work-i-am-neo',
    ),
    false,
  );
  assert.deepEqual(
    prunedWorking.map((s) => s.id),
    ['work-github'],
  );
  assert.deepEqual(
    prunedWorkingExtra.map((s) => s.id),
    ['work-github'],
  );
  assert.deepEqual(
    prunedGaming.map((s) => s.id),
    ['game-steam'],
  );
});

test('recently visited sites track up to 11 per mode independently while clipboard history stays shared and scrollable', async () => {
  const {
    MAX_RECENT_SITES,
    clearClipboardHistory,
    clearModeRecentSites,
    createEmptyRecentSitesByMode,
    recordClipboardText,
    recordRecentSite,
    shouldAutoImportClipboardText,
  } = await import('./quickHistory');

  assert.equal(MAX_RECENT_SITES, 11);
  let recent = createEmptyRecentSitesByMode();

  // Add 14 sites in Working mode -> capped at last 11 newest first
  for (let i = 1; i <= 14; i += 1) {
    recent = recordRecentSite(
      recent,
      'working',
      { title: `Site ${i}`, url: `https://example${i}.com/page` },
      1000 + i,
    );
  }
  assert.equal(recent.working.length, MAX_RECENT_SITES);
  assert.equal(recent.working[0].title, 'Site 14');
  assert.equal(recent.working[10].title, 'Site 4');
  assert.equal(recent.gaming.length, 0);
  assert.equal(recent.chill.length, 0);

  // Revisiting Site 6 bumps it to the top without duplicating
  recent = recordRecentSite(
    recent,
    'working',
    { title: 'Site 6 Revisited', url: 'https://example6.com/page/' },
    2000,
  );
  assert.equal(recent.working.length, 11);
  assert.equal(recent.working[0].title, 'Site 6 Revisited');

  // Gaming mode tracks its own separate list and blocks unsafe javascript: URLs
  recent = recordRecentSite(recent, 'gaming', { title: 'Steam', url: 'https://store.steampowered.com' }, 2100);
  recent = recordRecentSite(recent, 'gaming', { title: 'Bad', url: 'javascript:alert(1)' }, 2101);
  assert.equal(recent.gaming.length, 1);
  assert.equal(recent.gaming[0].title, 'Steam');

  // Clearing Working mode leaves Gaming mode untouched
  const afterClearWork = clearModeRecentSites(recent, 'working');
  assert.equal(afterClearWork.working.length, 0);
  assert.equal(afterClearWork.gaming.length, 1);

  // Shared Clipboard history deduplicates, ignores whitespace, promotes re-copied text, and clears cleanly
  let clips = recordClipboardText([], '   ', 3000);
  assert.equal(clips.length, 0);
  clips = recordClipboardText(clips, 'First copied snippet', 3001);
  clips = recordClipboardText(clips, 'Second copied snippet', 3002);
  clips = recordClipboardText(clips, 'First copied snippet', 3003);
  assert.equal(clips.length, 2);
  assert.equal(clips[0].text, 'First copied snippet');
  assert.equal(clips[1].text, 'Second copied snippet');
  assert.deepEqual(clearClipboardHistory(), []);

  // Cleared clipboard text stays suppressed on panel reopen/focus until brand-new text is copied
  assert.equal(
    shouldAutoImportClipboardText('First copied snippet', ['First copied snippet']),
    false,
  );
  assert.equal(
    shouldAutoImportClipboardText('  First copied snippet  ', ['First copied snippet']),
    false,
  );
  assert.equal(
    shouldAutoImportClipboardText('Brand new copied text', ['First copied snippet']),
    true,
  );
});

test('shadow mode resolves Google Incognito routing and enforces strict MV3 Incognito window rules', async () => {
  const {
    SHADOW_MODE_ENGINE_ID,
    resolveActiveSearchEngine,
  } = await import('./searchEngines');
  const {
    ALLOW_INCOGNITO_GUIDANCE,
    checkShadowIncognitoStatus,
    navigateToShadowUrl,
  } = await import('./search');

  const resolved = resolveActiveSearchEngine(SHADOW_MODE_ENGINE_ID, [], {
    engineId: 'google',
    browserName: 'Chrome',
  });
  assert.equal(resolved.isShadow, true);
  assert.equal(resolved.isAuto, false);
  assert.equal(resolved.engine.id, 'shadow');
  assert.equal(resolved.engine.name, 'Shadow Mode');

  const queryAction = resolveSearchAction('privacy test', resolved.engine.searchUrlTemplate);
  assert.deepEqual(queryAction, {
    kind: 'search',
    targetUrl: 'https://www.google.com/search?q=privacy%20test',
  });

  const directUrlAction = resolveSearchAction('example.com', resolved.engine.searchUrlTemplate);
  assert.equal(directUrlAction?.kind, 'url');
  assert.equal(directUrlAction?.targetUrl, 'https://example.com');

  const prevChrome = (globalThis as { chrome?: unknown }).chrome;
  try {
    // 1. Outside extension context: never falls back to a regular tab
    delete (globalThis as { chrome?: unknown }).chrome;
    assert.equal(await checkShadowIncognitoStatus(), 'unavailable');
    const unavailableResult = await navigateToShadowUrl(queryAction.targetUrl);
    assert.equal(unavailableResult.ok, false);
    if (!unavailableResult.ok) {
      assert.equal(unavailableResult.reason, 'extension-unavailable');
      assert.ok(unavailableResult.message.includes('Allow in Incognito'));
      assert.ok(unavailableResult.message.includes('chrome://extensions'));
    }

    // 2. Incognito permission DISABLED: checks isAllowedIncognitoAccess and never calls windows.create
    let createCalls = 0;
    (globalThis as { chrome?: unknown }).chrome = {
      runtime: {},
      extension: {
        isAllowedIncognitoAccess: (cb?: (allowed: boolean) => void) => cb?.(false),
      },
      windows: {
        create: () => {
          createCalls += 1;
        },
      },
    };
    assert.equal(await checkShadowIncognitoStatus(), 'disabled');
    const disabledResult = await navigateToShadowUrl(queryAction.targetUrl);
    assert.equal(createCalls, 0);
    assert.deepEqual(disabledResult, {
      ok: false,
      reason: 'incognito-disabled',
      message: ALLOW_INCOGNITO_GUIDANCE,
    });
    assert.ok(ALLOW_INCOGNITO_GUIDANCE.includes('Allow in Incognito'));
    assert.ok(
      ALLOW_INCOGNITO_GUIDANCE.includes('chrome://extensions → Mochi-Custom Browser Interface → Details'),
    );

    // 3. Incognito permission ENABLED: calls chrome.windows.create({ url, incognito: true, focused: true })
    const createPayloads: Array<{ url: string; incognito: boolean; focused?: boolean }> = [];
    (globalThis as { chrome?: unknown }).chrome = {
      runtime: {},
      extension: {
        isAllowedIncognitoAccess: (cb?: (allowed: boolean) => void) => cb?.(true),
      },
      windows: {
        create: (
          data: { url: string; incognito: boolean; focused?: boolean },
          cb?: (win: { id: number; incognito: boolean }) => void,
        ) => {
          createPayloads.push(data);
          cb?.({ id: 42, incognito: true });
        },
      },
    };
    assert.equal(await checkShadowIncognitoStatus(), 'allowed');
    const allowedResult = await navigateToShadowUrl(queryAction.targetUrl);
    assert.equal(createPayloads.length, 1);
    assert.equal(createPayloads[0].url, 'https://www.google.com/search?q=privacy%20test');
    assert.equal(createPayloads[0].incognito, true);
    assert.deepEqual(allowedResult, {
      ok: true,
      mode: 'incognito',
      windowId: 42,
    });

    // 4. Incognito disabled by browser/enterprise policy: handles runtime.lastError gracefully without fallback
    (globalThis as { chrome?: unknown }).chrome = {
      runtime: {
        lastError: { message: 'Incognito mode is disabled by enterprise policy.' },
      },
      extension: {
        isAllowedIncognitoAccess: () => Promise.resolve(true),
      },
      windows: {
        create: (_data: unknown, cb?: (win?: unknown) => void) => {
          cb?.(undefined);
        },
      },
    };
    const policyResult = await navigateToShadowUrl(queryAction.targetUrl);
    assert.equal(policyResult.ok, false);
    if (!policyResult.ok) {
      assert.equal(policyResult.reason, 'policy-disabled');
      assert.ok(policyResult.message.toLowerCase().includes('policy'));
      assert.ok(policyResult.message.toLowerCase().includes('regular window'));
    }

    // 5. Rejects non-http(s) URLs cleanly
    const unsafeResult = await navigateToShadowUrl('javascript:alert(1)');
    assert.equal(unsafeResult.ok, false);
  } finally {
    if (prevChrome === undefined) {
      delete (globalThis as { chrome?: unknown }).chrome;
    } else {
      (globalThis as { chrome?: unknown }).chrome = prevChrome;
    }
  }
});

test('gaming news detects user country, parses Google News regional feeds, and interleaves local & global stories', async () => {
  const {
    buildCountryGamingNewsSources,
    detectCountryCodeFromLocaleAndTimezone,
    getCountryDisplayName,
    getShortCountryLabel,
  } = await import('./gamingNewsCountry');
  const { mergeAndRankGamingNews, parseRssFeedXml } = await import('./gamingNewsParser');

  assert.equal(detectCountryCodeFromLocaleAndTimezone('Asia/Kolkata', ['en-US']), 'IN');
  assert.equal(detectCountryCodeFromLocaleAndTimezone('Europe/London', ['en-US']), 'GB');
  assert.equal(detectCountryCodeFromLocaleAndTimezone('UTC', ['en-AU']), 'AU');
  assert.equal(getCountryDisplayName('IN'), 'India');
  assert.equal(getShortCountryLabel('GB'), 'UK');

  const inSources = buildCountryGamingNewsSources('IN');
  assert.ok(inSources.some((src) => src.name === 'IGN India' && src.region === 'local'));
  assert.ok(inSources.some((src) => src.isGoogleNews && src.url.includes('gl=IN')));

  const googleNewsXml = `
    <rss version="2.0"><channel>
      <item>
        <title>BGMI Masters Series 2026 Finals Announced in Delhi - AFK Gaming</title>
        <link>https://news.google.com/rss/articles/bgmi-finals-2026</link>
        <pubDate>Fri, 11 Dec 2026 02:30:00 GMT</pubDate>
        <source url="https://afkgaming.com">AFK Gaming</source>
        <description>BGMI Masters Series 2026 Finals Announced in Delhi AFK Gaming</description>
      </item>
    </channel></rss>
  `;

  const localItems = parseRssFeedXml(googleNewsXml, 'India Gaming', 'events', 10, {
    region: 'local',
    countryCode: 'IN',
    isGoogleNews: true,
  });
  assert.equal(localItems.length, 1);
  assert.equal(localItems[0].source, 'AFK Gaming');
  assert.equal(localItems[0].title, 'BGMI Masters Series 2026 Finals Announced in Delhi');
  assert.equal(localItems[0].region, 'local');
  assert.equal(localItems[0].countryCode, 'IN');

  const globalXml = `
    <rss version="2.0"><channel>
      <item>
        <title>Half-Life 3 Rumors Spark Steam Surge</title>
        <link>https://www.pcgamer.com/hl3-rumors</link>
        <pubDate>Fri, 11 Dec 2026 03:00:00 GMT</pubDate>
        <description>Fresh datamining hints at a major Valve reveal next spring.</description>
      </item>
      <item>
        <title>GTA 6 Trailer 3 Breaks Viewership Records</title>
        <link>https://www.ign.com/gta-6-trailer-3</link>
        <pubDate>Fri, 11 Dec 2026 02:55:00 GMT</pubDate>
        <description>Rockstar Games hits 100 million views in under 12 hours.</description>
      </item>
    </channel></rss>
  `;
  const globalItems = parseRssFeedXml(globalXml, 'PC Gamer', 'launches', 10, {
    region: 'global',
  });

  const merged = mergeAndRankGamingNews([globalItems, localItems], 10);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].region, 'global');
  assert.equal(merged[1].region, 'local');
  assert.equal(merged[1].countryCode, 'IN');
  assert.equal(merged[2].region, 'global');
});

test('Chrome Extension MV3 bridge cycles modes, creates shortcuts from active tabs, and validates manifest.json', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    createShortcutFromChromeTab,
    getNextWorkspaceMode,
    isChromeExtensionRuntime,
    isSaveableTabUrl,
  } = await import('./extensionBridge');

  assert.equal(isChromeExtensionRuntime(), false);
  assert.equal(getNextWorkspaceMode('working'), 'gaming');
  assert.equal(getNextWorkspaceMode('gaming'), 'chill');
  assert.equal(getNextWorkspaceMode('chill'), 'working');

  assert.equal(isSaveableTabUrl('https://github.com/trending'), true);
  assert.equal(isSaveableTabUrl('chrome://extensions'), false);
  assert.equal(isSaveableTabUrl('chrome-extension://abc/index.html'), false);

  const tabShortcut = createShortcutFromChromeTab({
    title: 'GitHub — Where the world builds software',
    url: 'https://github.com',
  });
  assert.ok(tabShortcut);
  assert.equal(tabShortcut.name, 'GitHub');
  assert.equal(tabShortcut.url, 'https://github.com');
  assert.equal(createShortcutFromChromeTab({ title: 'Extensions', url: 'chrome://extensions' }), null);

  // Verify public/manifest.json complies with Chrome Extension Manifest V3
  const manifestPath = path.resolve(process.cwd(), 'public/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
    manifest_version: number;
    name?: string;
    short_name?: string;
    incognito?: string;
    chrome_url_overrides?: { newtab?: string };
    action?: { default_popup?: string };
    background?: { service_worker?: string; type?: string };
    commands?: Record<string, unknown>;
    permissions?: string[];
    host_permissions?: string[];
    icons?: Record<string, string>;
    content_security_policy?: { extension_pages?: string };
  };

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'Mochi-Custom Browser Interface');
  assert.equal(manifest.short_name, 'Mochi');
  assert.equal(manifest.incognito, 'split');
  assert.equal(manifest.chrome_url_overrides?.newtab, 'index.html');
  assert.equal(manifest.action?.default_popup, 'popup.html');
  assert.equal(manifest.background?.service_worker, 'background.js');
  assert.equal(manifest.background?.type, 'module');
  assert.ok(manifest.commands && 'cycle-workspace-mode' in manifest.commands);
  assert.ok(manifest.commands && 'open-mochi-tab' in manifest.commands);
  assert.ok(manifest.permissions?.includes('storage'));
  assert.ok(manifest.permissions?.includes('bookmarks'));
  assert.ok(manifest.permissions?.includes('contextMenus'));
  assert.ok(manifest.permissions?.includes('activeTab'));
  assert.ok(!manifest.permissions?.includes('<all_urls>'));
  assert.ok(manifest.host_permissions?.includes('https://news.google.com/*'));
  assert.ok(manifest.host_permissions?.includes('https://api.open-meteo.com/*'));
  assert.ok(!manifest.host_permissions?.includes('https://mobilesyrup.com/*'));
  assert.equal(manifest.icons?.['16'], 'icons/icon-16.png');
  assert.equal(manifest.icons?.['32'], 'icons/icon-32.png');
  assert.equal(manifest.icons?.['48'], 'icons/icon-48.png');
  assert.equal(manifest.icons?.['128'], 'icons/icon-128.png');
  assert.ok(manifest.content_security_policy?.extension_pages?.includes("script-src 'self'"));

  // Verify chrome.bookmarks handles chrome.runtime.lastError gracefully without throwing
  const { fetchChromeBookmarks, removeChromeBookmark } = await import('./bookmarks');
  const prevChrome = (globalThis as { chrome?: unknown }).chrome;
  try {
    (globalThis as { chrome?: unknown }).chrome = {
      runtime: { lastError: { message: 'Mock bookmarks permission error' } },
      bookmarks: {
        getTree: (cb: (nodes: unknown[]) => void) => cb([]),
        create: (_b: unknown, cb?: (res: unknown) => void) => cb?.(null),
        remove: (_id: string, cb?: () => void) => cb?.(),
      },
    };
    assert.equal(await fetchChromeBookmarks(), null);
    assert.equal(await removeChromeBookmark('999'), false);
  } finally {
    if (prevChrome === undefined) {
      delete (globalThis as { chrome?: unknown }).chrome;
    } else {
      (globalThis as { chrome?: unknown }).chrome = prevChrome;
    }
  }
});


