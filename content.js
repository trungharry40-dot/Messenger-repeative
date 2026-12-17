// Bộ hẹn giờ chạy trong tab Messenger: đóng tab là dừng hẳn.
(() => {
  const LIMITS = { minInterval: 30, maxInterval: 3600, maxCount: 20, maxMinutes: 240, maxLength: 500 };
  const SEND_LABELS = ['Press enter to send', 'Press Enter to send', 'Send', 'Nhấn Enter để gửi', 'Gửi'];
  let job = null, timer = null;
  let last = { status: 'idle', sent: 0, total: 0, note: '' };

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const conversation = () =>
    /^(\/messages)?(\/e2ee)?\/t\/[^/]+/.exec(location.pathname)?.[0] || null;
  const composer = () =>
    document.querySelector('[role="main"] [role="textbox"][contenteditable="true"]');
  const textOf = el => el.textContent.trim();

  function validate(c) {
    const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
    if (typeof c?.message !== 'string' || !c.message.trim()) return 'Hãy nhập nội dung tin nhắn.';
    if (c.message.length > LIMITS.maxLength) return `Tin nhắn tối đa ${LIMITS.maxLength} ký tự.`;
    if (!int(c.interval, LIMITS.minInterval, LIMITS.maxInterval)) return 'Khoảng cách phải từ 30 đến 3600 giây.';
    if (!int(c.count, 1, LIMITS.maxCount)) return 'Số lần gửi phải từ 1 đến 20.';
    if (!int(c.minutes, 0, LIMITS.maxMinutes)) return 'Thời gian tối đa phải từ 0 đến 240 phút.';
    return null;
  }

  function finish(status, note) {
    clearTimeout(timer);
    if (job) last = { status, note, sent: job.sent, total: job.count };
    job = null;
  }

  function pause(note) {
    if (!job || job.status !== 'running') return;
    clearTimeout(timer);
    job.status = 'paused';
    job.note = note;
    job.remaining = Math.max(0, job.nextAt - Date.now());
  }

  function schedule(ms) {
    clearTimeout(timer);
    job.nextAt = Date.now() + ms;
    timer = setTimeout(tick, ms);
  }

  // Trả về null nếu gửi được, ngược lại là lý do lỗi.
  async function send(current) {
    const box = composer();
    if (!box) return 'Không tìm thấy ô nhập tin nhắn.';
    if (textOf(box)) return 'Ô nhập đang có bản nháp, hãy xóa rồi bấm Tiếp tục.';
    box.focus();
    document.execCommand('insertText', false, current.message);
    await sleep(400);
    // Kiểm tra lại: người dùng có thể vừa bấm Dừng/Tạm dừng hoặc đổi chat.
    if (job !== current || current.status !== 'running' || conversation() !== current.chat) {
      return 'Đã hủy lượt gửi. Kiểm tra bản nháp còn trong ô nhập.';
    }
    const main = document.querySelector('[role="main"]');
    const button = SEND_LABELS.map(l => main.querySelector(`[aria-label="${l}"]`)).find(Boolean);
    if (button) button.click();
    else box.dispatchEvent(new KeyboardEvent('keydown',
      { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    await sleep(800);
    return composer() && textOf(composer()) ? 'Tin nhắn chưa được gửi đi.' : null;
  }

  async function tick() {
    const current = job;
    if (!current || current.status !== 'running' || current.busy) return;
    if (current.endAt && Date.now() >= current.endAt) return finish('done', 'Đã hết thời gian.');
    if (!navigator.onLine) return pause('Mất kết nối Internet.');
    if (conversation() !== current.chat) return pause('Bạn đã chuyển sang cuộc trò chuyện khác.');
    current.busy = true;
    const error = await send(current);
    current.busy = false;
    if (job !== current) return;
    if (error) return pause(error);
    current.sent++;
    if (current.sent >= current.count) return finish('done', 'Đã gửi đủ số lần.');
    if (current.status === 'running') schedule(current.interval * 1000);
    else current.remaining = current.interval * 1000;
  }

  const actions = {
    start(config) {
      if (job) return 'Đang có một phiên chạy, hãy bấm Dừng trước.';
      const error = validate(config);
      if (error) return error;
      const chat = conversation();
      if (!chat || !composer()) return 'Hãy mở một cuộc trò chuyện trước.';
      job = {
        ...config, chat, sent: 0, status: 'running', note: '',
        message: config.message.replace(/\s*\n\s*/g, ' ').trim(),
        endAt: config.minutes ? Date.now() + config.minutes * 60000 : 0
      };
      schedule(0);
    },
    pause() { pause('Bạn đã tạm dừng.'); },
    resume() {
      if (job?.status !== 'paused') return;
      if (conversation() !== job.chat) return 'Hãy quay lại đúng cuộc trò chuyện ban đầu.';
      job.status = 'running';
      job.note = '';
      // Luôn chờ ít nhất 5 giây để tránh gửi dồn.
      schedule(Math.max(5000, job.remaining));
    },
    stop() { finish('stopped', 'Bạn đã dừng.'); },
    status() {}
  };

  const snapshot = () => job
    ? { status: job.status, note: job.note, sent: job.sent, total: job.count,
        wait: job.status === 'running' ? Math.max(0, Math.ceil((job.nextAt - Date.now()) / 1000)) : 0 }
    : last;

  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    const error = Object.hasOwn(actions, msg.type) ? actions[msg.type](msg.config) : 'Lệnh không hợp lệ.';
    reply({ ...snapshot(), error: error || '' });
  });
  window.addEventListener('offline', () => pause('Mất kết nối Internet.'));
})();
