const $ = id => document.getElementById(id);
const FIELDS = ['message', 'interval', 'count', 'minutes'];
let state = null, pending = null;

const readConfig = () => ({
  message: $('message').value,
  interval: Number($('interval').value),
  count: Number($('count').value),
  minutes: Number($('minutes').value)
});

async function call(type, config) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    state = await chrome.tabs.sendMessage(tab.id, { type, config });
    if (type !== 'status') $('error').textContent = state.error;
  } catch {
    state = null;
  }
  render();
}

function render() {
  const s = state?.status;
  const active = s === 'running' || s === 'paused';
  $('start').disabled = !state || s === 'running' || !!pending;
  $('start').textContent = s === 'paused' ? 'Tiếp tục' : 'Bắt đầu';
  $('pause').disabled = s !== 'running';
  $('stop').disabled = !active;
  FIELDS.forEach(f => $(f).disabled = active || !!pending);
  if (!state) {
    $('status').textContent = 'Mở Messenger trong tab này rồi tải lại trang (F5).';
    return;
  }
  const names = { idle: 'Sẵn sàng', running: 'Đang chạy', paused: 'Tạm dừng', done: 'Hoàn thành', stopped: 'Đã dừng' };
  let text = `${names[s]} · đã gửi ${state.sent}/${state.total || readConfig().count}`;
  if (s === 'running') text += ` · lượt kế sau ${state.wait}s`;
  if (state.note) text += ` · ${state.note}`;
  $('status').textContent = text;
}

function closeConfirm() {
  pending = null;
  $('confirm').hidden = true;
  render();
}

$('start').onclick = () => {
  if (state?.status === 'paused') return call('resume');
  const c = readConfig();
  const invalid = FIELDS.slice(1).some(f => !$(f).checkValidity() || !$(f).value);
  if (!c.message.trim() || invalid) {
    $('error').textContent = 'Kiểm tra lại: cần có nội dung, giãn cách ≥ 30 giây, số lần 1–20, thời gian 0–240 phút.';
    return;
  }
  $('error').textContent = '';
  pending = c;
  $('confirmText').textContent =
    `Gửi tối đa ${c.count} tin, cách nhau ${c.interval} giây, vào cuộc trò chuyện đang mở. ` +
    'Tin đầu tiên gửi ngay. Hãy chắc rằng người nhận đồng ý.';
  $('confirm').hidden = false;
  render();
};
$('yes').onclick = async () => {
  const config = pending;
  await chrome.storage.local.set({ config });
  closeConfirm();
  await call('start', config);
};
$('no').onclick = closeConfirm;
$('pause').onclick = () => call('pause');
$('stop').onclick = () => call('stop');

chrome.storage.local.get('config').then(({ config }) => {
  if (config) FIELDS.forEach(f => $(f).value = config[f]);
  call('status');
  setInterval(() => call('status'), 1000);
});
