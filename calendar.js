// Booking dates are civil days in Bishkek, regardless of the visitor's time zone.
function bookingCalendar(selectedDate, onNavigate) {
  const ky = GN_LANG === "ky"
  const weekdays = ky ? ["жк","дш","шш","шр","бш","жм","иш"] : ["вс","пн","вт","ср","чт","пт","сб"]
  const months = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"]
  const hours = ["10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00"]
  const busy = new Set()
  const iso = d => d.toISOString().slice(0, 10)
  const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Bishkek"}).format(new Date())
  const offset = days => iso(new Date(Date.parse(today) + days * 86400000))
  const first = offset(1), last = offset(60)
  const days = document.getElementById("mDays")
  const prev = document.getElementById("calPrev")
  const next = document.getElementById("calNext")
  const slotId = (date, time) => date + "_" + time
  const freeHours = date => hours.filter(time => !busy.has(slotId(date, time)))
  const valid = date => /^\d{4}-\d\d-\d\d$/.test(date) && date >= first && date <= last &&
    Number.isFinite(Date.parse(date)) && iso(new Date(date)) === date && freeHours(date).length > 0
  function nice(date) {
    const d = new Date(date)
    const month = months[d.getUTCMonth()].slice(0, 3).toLowerCase()
    return weekdays[d.getUTCDay()] + ", " + d.getUTCDate() + " " + (!ky && month === "май" ? "мая" : month)
  }
  let view = new Date(first.slice(0, 7) + "-01")
  function shift(delta) {
    return new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() + delta, 1))
  }
  function renderMonth() {
    const month = view.getUTCMonth(), year = view.getUTCFullYear()
    document.getElementById("calTitle").textContent = months[month] + " " + year
    prev.disabled = iso(view) <= first
    next.disabled = iso(shift(1)) > last
    const focused = days.contains(document.activeElement) && document.activeElement.dataset.v
    days.replaceChildren()
    for (let n = 1; n <= new Date(Date.UTC(year, month + 1, 0)).getUTCDate(); n++) {
      const date = iso(new Date(Date.UTC(year, month, n)))
      const b = document.createElement("button")
      b.type = "button"
      b.className = "pick"
      b.dataset.v = date
      b.disabled = !valid(date)
      if (n === 1) b.style.gridColumnStart = (view.getUTCDay() + 6) % 7 + 1
      if (date === today) b.setAttribute("aria-current", "date")
      if (date === selectedDate()) b.classList.add("on")
      b.setAttribute("aria-pressed", String(date === selectedDate()))
      b.setAttribute("aria-label", nice(date) + " " + year)
      b.textContent = n
      days.appendChild(b)
      if (focused === date) b.focus({preventScroll:true})
    }
  }
  function showMonth(date) {
    view = new Date(date.slice(0, 7) + "-01")
    renderMonth()
  }
  function watch(db, fs, onChange) {
    const query = fs.query(fs.collection(db, "busy"), fs.where("date", ">=", first), fs.where("date", "<=", last))
    return fs.onSnapshot(query, snap => {
      busy.clear()
      snap.forEach(doc => busy.add(doc.id))
      if (onChange) onChange()
      renderMonth()
    }, () => {
      // Confirmation still checks the slot atomically if the live feed is unavailable.
      const note = document.getElementById("availability")
      if (note) note.textContent = ky ? "Бош убакытты арыз бергенде текшеребиз." : "Проверим свободное время при отправке заявки."
    })
  }
  prev.setAttribute("aria-label", ky ? "Мурунку ай" : "Предыдущий месяц")
  next.setAttribute("aria-label", ky ? "Кийинки ай" : "Следующий месяц")
  function navigate(delta) {
    view = shift(delta)
    if (onNavigate) onNavigate()
    renderMonth()
  }
  prev.onclick = () => navigate(-1)
  next.onclick = () => navigate(1)
  document.getElementById("calWd").innerHTML = [1,2,3,4,5,6,0].map(i => "<span>" + weekdays[i] + "</span>").join("")
  renderMonth()
  return { days, nice, freeHours, slotId, valid, busy, renderMonth, showMonth, watch }
}

// Calendar links never contain a client's name, phone number or notes.
function meetingEvent(meeting, title, location, details) {
  const date = new Date(meeting.date + "T" + meeting.time + ":00+06:00")
  if (!Number.isFinite(date.getTime())) return null
  const stamp = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
  const start = stamp(date), end = stamp(new Date(date.getTime() + 3600000))
  const params = new URLSearchParams({action:"TEMPLATE", text:title, dates:start + "/" + end, location, details})
  return { start, end, href:"https://calendar.google.com/calendar/r/eventedit?" + params }
}
