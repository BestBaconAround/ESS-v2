/* Demo backend for the Pro mockups. It runs inside the page: no server, no network. Every call goes through request(),
   which waits a short random time, answers from made-up data and writes a line to the log panel (bottom right).
   Reads work. Anything that would change a system (settings, commands) is refused with 403, the way the beta API is meant to.
   Pages can add their own routes with ProApi.route(method, path, handler). */
(function () {
  const PRODUCT = 'SAN-DEMO-0042';
  const BASE_DAY = {"solar":[0,0,0,0,0,0,0.02,0.34,0.96,1.62,2.08,2.38,2.14,2.42,2.18,1.54,0.68,0.12,0,0,0,0,0,0],"consumption":[0.52,0.46,0.44,0.42,0.45,0.58,0.92,1.68,1.34,1.08,1.04,1.1,1.13,1.18,1.09,1.22,1.64,2.18,2.36,1.94,1.42,1.08,0.78,0.61],"grid":[0.52,0.46,0.44,0.42,0.45,0.58,0.9,0.62,0.12,-0.1,-0.24,-0.42,-0.36,-0.48,-0.35,-0.08,0.22,0.76,0.98,0.64,0.48,0.44,0.38,0.32],"soc":[34,34,34,33,33,33,32,27,25,24,25,27,29,34,40,44,41,34,26,21,18,16,15,15],"battery":[0,0,0,0,0,0,0,-0.72,-0.26,0.44,0.8,0.86,0.65,0.76,0.74,0.24,-0.74,-1.3,-1.38,-1.3,-0.94,-0.64,-0.4,-0.29],"generator":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"dc_solar":[0,0,0,0,0,0,0.02,0.26,0.72,1.22,1.58,1.8,1.62,1.84,1.66,1.16,0.52,0.09,0,0,0,0,0,0],"ac_solar":[0,0,0,0,0,0,0,0.08,0.24,0.4,0.5,0.58,0.52,0.58,0.52,0.38,0.16,0.03,0,0,0,0,0,0]};
  const BASE_BARS = {"MONTH":{"labels":["Dec 1","Dec 2","Dec 3","Dec 4","Dec 5","Dec 6","Dec 7","Dec 8","Dec 9","Dec 10","Dec 11"],"solar":[16.4,18.2,11.5,19.1,17.8,14.2,9.4,15.6,18.9,17.1,14.8],"sold":[3.8,4.9,1.2,5.6,4.4,2.7,0.6,3.1,5.2,4.1,2.9]},"YEAR":{"labels":["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],"solar":[410,485,620,740,865,920,955,890,760,610,465,298],"sold":[82,118,195,260,340,390,415,370,285,180,102,58]}};
  const SETTINGS = {"arc_setup":"enabled","btn_en":"on","bat_type":"Lithium","bat_ch_i_max":"150","bat_dch_i_max":"150","bat_dod":"90","bat_og_dod":"90","bat_og_rst_pc":"10","bat_ch_v_max":"55.8","bms_proto":"Lion Energy BMS (default)","bat_cell_v_max":"3640","cell_v_delta":"1000","sys_work_md":"Limit Grid Consumption","grid_sell":"Disabled (raw 1)","ct_lim_w":"0","pk_shv_w":"8000","grid_std":"IEEE 1547-2018 (US)","grid_v_min":"211.2","grid_v_max":"264.0","grid_f_min":"58.50","grid_f_max":"61.20","gen_en":"Enabled","gen_st_pc":"20","gen_end_pc":"80","gen_w":"7500","gen_ch_i":"75","gen_pri_pc":"50","gen_warm_tm":"60","gen_ch":"Enabled","acc_port_sel":"2","acc_chg_dsbl_soc":"85","acc_resp_ce":"Enabled","acc_trip_f":"62.00","ct_rat":"2000:1 (200A / 100mA)","pv_inp_type":"0","grid_only_pv_chg":false,"bat_com_type":"CAN","grid_island":true,"grid_bat_pri":false,"backup_en":true,"grid_tou_en":true,"la_ch_i":"150","bat_rst_pc":"5","bat_v_max":"54.0","bat_cell_v_min":"2650","cell_drt_v":"3500","bat_act":false,"bat_qty":"12","ch_t_low_min":"0","ch_t_low_max":"10","ch_t_high_min":"45","ch_t_high_max":"50","bms_temp_derate":"75","bms_temp_co":"79","bat_ch_strtg_en":true,"bat_dch_strtg_en":true,"bat_ch_v_en":"3500","bat_dch_v_en":"2750","bat_ch_soc_en":"100","bat_dch_soc_en":"10","bat_dch_pc":"100","grid_sell_pc":"100","ch_soc":"100","exp_w_adj":"0","grid_md":"United States","grid_type":"120V/240V split phase","grid_cap_w":"8000","grid_ch_max":"8000","grid_sell_max":"8000","grid_sell_i":"33","grid_tfr_adj_t":"60","gen_op_tm":"60","gen_cl_tm":"60","gen_v_min":"200","gen_v_max":"264","gen_f_min":"55","gen_f_max":"65","gen_stop_duty_cycle":"0","gen_stop_buffer_tm":"30","gen_start_buffer_tm":"30","par_en":false,"par_asgmt":"Parent","par_bat_bank":true,"par_com_ct":false,"par_ch_i":"150","par_dch_i":"150","mb_addr":"1","inv_qty":"4","inv_addr":"1","grid_v_rsp":false,"grid_f_rsp":false,"grid_lk_det":true,"grid_ins_det":false,"grid_lvrt":false,"grid_hvrt":false,"grid_dis_ch":false,"grid_pv_opt":false,"shutoff_soc":"5","force_ch_soc":"5","wcm_rst":false,"def_en":false};
  const COMMANDS = ['Reset BMS SOC','Reset Communicator','Reset Inverter','Set Default Settings','Texas Grid Standard','Set HECO Settings','Write Registers','Write Register Batch'];

  const log = [];
  const routes = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (seed) => { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const r2 = (v) => Math.round(v * 100) / 100;

  function dayFor(date) {
    const r = rnd('day' + date);
    const f = date === '2026-12-11' ? 1 : 0.35 + 0.65 * r();      // weather: how sunny that day was
    const out = {};
    for (const id of ['solar', 'dc_solar', 'ac_solar']) out[id] = BASE_DAY[id].map((v) => r2(v * f));
    out.consumption = BASE_DAY.consumption.map((v) => (date === '2026-12-11' ? v : r2(v * (0.92 + 0.16 * r()))));
    out.battery = BASE_DAY.battery.map((v, i) => r2(date === '2026-12-11' ? v : Math.max(-2.5, Math.min(2.5, v * f + (out.solar[i] - BASE_DAY.solar[i]) * 0.2))));
    out.grid = out.consumption.map((c, i) => r2(c + out.battery[i] - out.solar[i]));      // grid negative = exporting
    const off = date === '2026-12-11' ? 0 : Math.round((r() - 0.5) * 20);
    out.soc = BASE_DAY.soc.map((v) => Math.max(10, Math.min(100, v + off)));
    out.generator = BASE_DAY.generator.slice();
    return out;
  }

  function barsFor(range, date) {
    const d = new Date(date + 'T12:00:00');
    const r = rnd(range + date.slice(0, range === 'YEAR' ? 4 : 7));
    if (range === 'MONTH') {
      const last = (d.getFullYear() === 2026 && d.getMonth() === 11) ? 11 : new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      const mon = d.toLocaleString('en-US', { month: 'short' });
      const labels = Array.from({ length: last }, (_, i) => mon + ' ' + (i + 1));
      if (d.getMonth() === 11 && d.getFullYear() === 2026) return { labels, solar: BASE_BARS.MONTH.solar.slice(0, last), sold: BASE_BARS.MONTH.sold.slice(0, last) };
      const solar = labels.map(() => r2(8 + 12 * r())); return { labels, solar, sold: solar.map((v) => r2(v * (0.1 + 0.2 * r()))) };
    }
    if (d.getFullYear() === 2026) return BASE_BARS.YEAR;
    const f = 0.8 + 0.4 * r();
    return { labels: BASE_BARS.YEAR.labels, solar: BASE_BARS.YEAR.solar.map((v) => Math.round(v * f)), sold: BASE_BARS.YEAR.sold.map((v) => Math.round(v * f)) };
  }

  function realtime() {
    const t = new Date(); const h = t.getHours() + t.getMinutes() / 60;
    const sun = Math.max(0, Math.sin(((h - 6) / 13) * Math.PI));
    const solar = Math.round(2400 * sun * (0.95 + 0.1 * Math.random()));
    const load = Math.round(900 + 400 * Math.random());
    const batt = Math.round(Math.max(-1200, Math.min(1200, solar - load - 300)));
    return { updated: t.toISOString(), solar_w: solar, load_w: load, battery_w: batt, grid_w: load + batt - solar, soc_pct: 29 };
  }

  route('GET', '/products/' + PRODUCT, () => ({ id: PRODUCT, name: 'Sanctuary 2 — Demo Unit', online: true, source: 'Lion Energy', components: ['EMS-C', 'battery_1', 'inverter_1'] }));
  route('GET', '/products/' + PRODUCT + '/realtime', () => realtime());
  route('GET', '/products/' + PRODUCT + '/history', (q) => {
    const range = q.range || 'DAY', date = q.date || '2026-12-11';
    return range === 'MONTH' || range === 'YEAR' ? { range, date, bars: barsFor(range, date) } : { range, date, series: dayFor(date) };
  });
  route('GET', '/products/' + PRODUCT + '/settings', () => ({ product: PRODUCT, read_at: new Date().toISOString(), values: SETTINGS }));

  // Writes are always refused in the beta. These two exist so the refusal can be shown.
  route('PUT', '/products/' + PRODUCT + '/settings', () => { throw { status: 403, error: 'read_only_beta', message: 'Settings cannot be written in the beta.' }; });
  route('POST', '/products/' + PRODUCT + '/commands', (q, body) => { throw { status: 403, error: 'read_only_beta', message: 'Command "' + ((body && body.command) || '?') + '" is blocked in the beta.' }; });

  function route(method, path, fn) { routes[method + ' ' + path] = fn; }

  async function request(method, url, body) {
    const t0 = performance.now();
    const [path, qs] = url.split('?');
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    await sleep(120 + Math.random() * 280);
    const fn = routes[method + ' ' + path];
    let status = 200, data;
    try {
      if (!fn) throw { status: 404, error: 'not_found', message: 'No such demo route.' };
      data = fn(q, body);
    } catch (e) { status = e.status || 500; data = { error: e.error || 'error', message: e.message || String(e) }; }
    const entry = { method, url, status, ms: Math.round(performance.now() - t0), at: new Date(), data };
    log.push(entry); if (log.length > 60) log.shift();
    render();
    if (status >= 400) { const err = new Error(data.message); err.status = status; err.data = data; throw err; }
    return data;
  }

  /* ---- log panel ---- */
  let panel, list, count;
  function ui() {
    if (panel || !document.body) return;
    const st = document.createElement('style');
    st.textContent = '#proApiBox{position:fixed;right:12px;bottom:12px;z-index:99999;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;color:#e6e8ec}#proApiBtn{background:#171c26;color:#f0c438;border:1px solid #f0c43877;border-radius:99px;padding:6px 12px;cursor:pointer;font:inherit;font-weight:700}#proApiPanel{display:none;width:min(420px,92vw);max-height:60vh;overflow:auto;background:#10141a;border:1px solid #323c48;border-radius:10px;padding:10px;margin-bottom:8px;box-shadow:0 8px 30px #0008}#proApiBox.open #proApiPanel{display:block}.pa-row{border-top:1px solid #262e38;padding:5px 0}.pa-ok{color:#4ade80}.pa-bad{color:#f87171}.pa-dim{color:#8d97a4}.pa-try{background:#2a3140;color:#e6e8ec;border:1px solid #323c48;border-radius:6px;padding:4px 8px;cursor:pointer;font:inherit;margin:4px 6px 4px 0}';
    document.head.appendChild(st);
    panel = document.createElement('div'); panel.id = 'proApiBox';
    panel.innerHTML = '<div id="proApiPanel"><div><b>Demo backend</b> <span class="pa-dim">(runs in this page, made-up data)</span></div><div><button class="pa-try" data-t="set">Try saving a setting</button><button class="pa-try" data-t="cmd">Try Reset Inverter</button></div><div id="proApiList"></div></div><button id="proApiBtn" type="button">DEMO BACKEND · <span id="proApiCount">0</span> calls</button>';
    document.body.appendChild(panel);
    list = panel.querySelector('#proApiList'); count = panel.querySelector('#proApiCount');
    panel.querySelector('#proApiBtn').onclick = () => panel.classList.toggle('open');
    panel.querySelectorAll('.pa-try').forEach((b) => b.onclick = () => {
      const p = request.bind(null);
      (b.dataset.t === 'set' ? p('PUT', '/products/' + PRODUCT + '/settings', { bat_ch_i_max: 50 }) : p('POST', '/products/' + PRODUCT + '/commands', { command: 'Reset Inverter' })).catch(() => {});
    });
    render();
  }
  function render() {
    if (!panel) return;
    count.textContent = log.length;
    list.innerHTML = log.slice().reverse().map((e) => '<div class="pa-row"><span class="' + (e.status < 400 ? 'pa-ok' : 'pa-bad') + '">' + e.status + '</span> ' + e.method + ' ' + e.url.replace('/products/' + PRODUCT, '…') + ' <span class="pa-dim">' + e.ms + ' ms</span>' + (e.status >= 400 ? '<div class="pa-bad">' + e.data.error + ': ' + e.data.message + '</div>' : '') + '</div>').join('');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();

  window.ProApi = {
    product: PRODUCT, route, request, log,
    get: (url) => request('GET', url),
    put: (url, body) => request('PUT', url, body),
    post: (url, body) => request('POST', url, body),
  };
})();
