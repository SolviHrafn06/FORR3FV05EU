export function setupHands(setPlaying) {
  const video = document.querySelector('#video');
  const canvas = document.querySelector('#landmarks');
  const ctx = canvas.getContext('2d');
  const button = document.querySelector('#camera');
  const status = document.querySelector('#hand-status');
  let detector, stream, frame, lastTime = -1, generation = 0;

  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    lastTime = -1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    document.querySelector('#camera-empty').hidden = false;
    button.textContent = 'Kveikja á myndavél';
    status.textContent = 'Myndavélin er slökkt.';
  }

  function detect(now) {
    if (!stream) return;
    try {
      if (video.readyState >= 2 && video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const result = detector.detectForVideo(video, now);
        const points = result.landmarks[0];
        let message = 'Sýndu höndina í mynd.';
        if (points) {
          // 1 - x passar við spegluðu myndina. Miðjan kemur í veg fyrir sífelld skipti.
          const x = 1 - (points[0].x + points[9].x) / 2;
          if (x < 0.4) setPlaying(true);
          if (x > 0.6) setPlaying(false);
          message = x < 0.4 ? 'Vinstri — hreyfing í gangi' : x > 0.6 ? 'Hægri — hreyfing stöðvuð' : 'Færðu höndina til vinstri eða hægri.';
          ctx.strokeStyle = '#6ff3aa';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(points[0].x * canvas.width, points[0].y * canvas.height);
          ctx.lineTo(points[9].x * canvas.width, points[9].y * canvas.height);
          ctx.stroke();
          for (const id of [0, 9]) {
            const x = points[id].x * canvas.width, y = points[id].y * canvas.height;
            ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fillStyle = ctx.strokeStyle; ctx.fill();
          }
        }
        if (status.textContent !== message) status.textContent = message;
      }
      frame = requestAnimationFrame(detect);
    } catch (error) {
      stop();
      status.textContent = 'Handastjórnun stöðvaðist. Kveiktu aftur á myndavélinni.';
      console.error(error);
    }
  }

  button.addEventListener('click', async () => {
    if (stream) { stop(); return; }
    button.disabled = true;
    const current = ++generation;
    status.textContent = 'Ræsi myndavél og handastjórnun…';
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Opnaðu síðuna yfir HTTPS eða localhost.');
      if (!detector) {
        const { FilesetResolver, HandLandmarker } = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
        detector = await HandLandmarker.createFromOptions(
          await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'),
          { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' }, runningMode: 'VIDEO', numHands: 1 }
        );
      }
      if (current !== generation) return;
      const cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      if (current !== generation) { cameraStream.getTracks().forEach(track => track.stop()); return; }
      stream = cameraStream;
      video.srcObject = stream;
      await video.play();
      document.querySelector('#camera-empty').hidden = true;
      button.textContent = 'Slökkva á myndavél';
      frame = requestAnimationFrame(detect);
    } catch (error) {
      stop();
      status.textContent = error.name === 'NotAllowedError'
        ? 'Aðgangi að myndavélinni var hafnað. Leyfðu aðgang í vafranum og reyndu aftur.'
        : `Gat ekki opnað myndavélina. Athugaðu nettenginguna og myndavélarleyfi í vafranum. ${error.message}`;
    } finally { button.disabled = false; }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && stream) stop(); });
  window.addEventListener('pagehide', stop);
  return stop;
}
