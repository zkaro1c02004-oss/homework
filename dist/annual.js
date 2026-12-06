(() => {
  const scenarioButtons = [...document.querySelectorAll('[data-scenario]')];
  const seconds = document.querySelector('#extra-seconds');
  const frequency = document.querySelector('#daily-times');
  const secondsDisplay = document.querySelector('#seconds-value');
  const assumption = document.querySelector('#estimate-assumption');
  const label = document.querySelector('#annual-result-label');
  const volumeDisplay = document.querySelector('#annual-volume');
  const chart = document.querySelector('#year-chart');
  const chartBars = [...chart.children];
  const comparison = document.querySelector('#compare');
  const savings = document.querySelector('#savings-text strong');
  const advice = document.querySelector('#scenario-tip');
  const months = [31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
  const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
  const scenarios = {
    brush: { seconds: 30, times: 2, flow: 6, tip: '刷牙时先关龙头，漱口时再开。' },
    hands: { seconds: 15, times: 5, flow: 6, tip: '搓洗双手时关水，冲净时再开。' },
    kitchen: { seconds: 30, times: 1, flow: 6, tip: '先接水再分批洗菜，换菜时关龙头。' },
    shower: { seconds: 60, times: 1, flow: 8, tip: '涂沐浴露时先关水，冲洗时再开。' },
  };
  let current = scenarios.brush;
  let shorten = false;

  function dailyCount() {
    return Math.min(30, Math.max(0, Math.round(Number(frequency.value)) || 0));
  }

  function update() {
    const time = Number(seconds.value);
    const events = dailyCount();
    const before = time * current.flow * events / 60;
    const after = Math.max(0, time - 10) * current.flow * events / 60;
    const daily = shorten ? after : before;
    const annual = number.format(daily * 365);
    const chartMax = Math.max(3000, before * 365);

    secondsDisplay.textContent = `${time} 秒`;
    seconds.setAttribute('aria-valuetext', `${time} 秒`);
    seconds.style.setProperty('--fill', `${time / 1.2}%`);
    assumption.textContent = `演示按 ${current.flow} 升/分钟、每年 365 天估算，可调整时长和次数。`;
    volumeDisplay.firstChild.nodeValue = `${annual} `;
    label.textContent = shorten ? '提前关水后，一年多用水' : '一年估算多用水';
    chart.setAttribute('aria-label', `一年用水逐月累积，到十二月底累计 ${annual} 升`);
    chartBars.forEach((bar, index) => bar.style.setProperty('--height', String((daily * months[index]) / chartMax)));
    savings.textContent = `${number.format((before - after) * 365)} 升`;
    comparison.setAttribute('aria-pressed', String(shorten));
    comparison.textContent = shorten ? '恢复原有时长' : '试试提前 10 秒关水';
  }

  scenarioButtons.forEach(button => button.addEventListener('click', () => {
    current = scenarios[button.dataset.scenario];
    scenarioButtons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    seconds.value = current.seconds;
    frequency.value = current.times;
    advice.textContent = current.tip;
    update();
  }));
  seconds.addEventListener('input', update);
  frequency.addEventListener('input', update);
  frequency.addEventListener('change', () => { frequency.value = dailyCount(); update(); });
  comparison.addEventListener('click', () => { shorten = !shorten; update(); });
  update();
})();
