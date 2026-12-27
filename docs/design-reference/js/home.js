/* Home: one sentence, the strip and what it is, the chart (or, in the first month, the calendar), what you hold, the next dates. */
const scaleOf = (M, room) => room / Math.max(1, ...M.held.map((p) => exactYears(p.age)));
/** The chart takes the height that the words above it leave, so that its ranges stand at the lower edge of the window. */
const chartRoom = (host, below, least, most) => within(innerHeight - host.getBoundingClientRect().top - scrollY - below, least, most);

function homeHTML(c, { behind = false } = {}) {
  const { M } = c, young = isYoung(M), long = M.value > 8 * M.invested && M.years.filter((y) => y.cost).length > 1;
  const H1 = behind ? 'p' : 'h1';
  const strip = own.strip ? `<div class="strip-host${behind ? '' : ' is-shared'}"></div>` : '';
  const chart = young
    ? `<section class="mine" aria-labelledby="h-mine"><h2 id="h-mine">${Cap(monthsOf(c, M))}</h2>${monthHTML(c, M)}<p class="quiet">${c.t(`On <b>${c.f.date(chartFrom(M), { noYear: true })}</b> the record is a month old, and its chart begins.`, `A <b>${c.f.date(chartFrom(M), { noYear: true })}</b> o registo faz um mês e o gráfico começa.`)}</p></section>`
    : `<section class="over" aria-labelledby="h-over"><div class="over-head"><h2 id="h-over">${c.t('Value over time', 'Valor ao longo do tempo')}</h2>${sinceHTML(c, M)}<a class="icon-btn" href="${c.href('chart')}" aria-label="${c.t('Open the chart large', 'Abrir o gráfico em grande')}">${icon('large', 22)}</a></div>
      <div class="chart-host" data-chart="value"></div>${rangesHTML(c, M, rangeOn(M))}
      ${long ? '' : `<details class="as-table"><summary>${icon('down', 20)}${c.w.table}</summary>${yearsHTML(c, M)}</details>`}</section>`;
  const table = long ? `<section class="by-year" aria-labelledby="h-by-year"><h2 id="h-by-year">${c.t('By year of purchase', 'Por ano de compra')}</h2>${yearsHTML(c, M)}</section>` : '';
  return `<${H1} class="vh">${c.w.nav.home}</${H1}>
    <div class="home${young ? ' is-young' : ''}${long ? ' is-long' : ''}${own.strip ? '' : ' no-strip'}">
      <div class="say" data-readout></div>
      <div class="strip-part">${strip}<div class="line"></div></div>
      ${dueHTML(c, M)}
      ${chart}${table}
      <div class="aside">${coinsHTML(c, M)}${datesHTML(c, M)}</div><div class="below">${backHTML(c)}${backwardsHTML(c, M)}</div>
    </div>`;
}
function mountHome(c, root, { behind = false } = {}) {
  const { M } = c, day = c.person + c.day;
  const play = !behind && M.birthdays.length > 0 && !own.played.has(day);
  if (play) own.played.add(day);
  const pic = mountPicture(c, M, root, { play, ...keepRange(M), chartHeight: (W, host) => (isWide() ? chartRoom(host, 60, 232, 440) : chartRoom(host, 132, 172, 250)) });
  /* a purchase that has just been saved is still standing when Home opens, and then steps in among the others */
  if (!behind && own.arrived && pic.strip) { const id = own.arrived; own.arrived = null; if (!still() && M.held.length > 1) { pic.strip.lift(id, true); setTimeout(() => pic.strip.host.isConnected && pic.strip.lift(null), 1500); } }
  return pic;
}
