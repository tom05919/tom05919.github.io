const video = document.querySelector('#run')
const canvas = document.querySelector('.map canvas')
const ctx = canvas.getContext('2d')
const box = document.querySelector('#box')
const state = document.querySelector('#state')
const seek = document.querySelector('#seek')
const play = document.querySelector('#play')
const speed = document.querySelector('#speed')
const jump = document.querySelector('#jump')
const moment = document.querySelector('#moment')
const commentary = document.querySelector('#commentary')

// Each camera frame has a matching scan in centimeters, relative to the robot.
function drawScan({ point, trail, scan, box }) {
  const w = canvas.width / 2
  const h = canvas.height / 2
  const scale = h / 640
  const color = box ? '#baff84' : '#ffbc60'
  ctx.setTransform(2, 0, 0, 2, w, h * 1.13)
  ctx.clearRect(-w, -h, w * 2, h * 2)
  ctx.strokeStyle = '#293b36'
  function circle(x, y, radius) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, 2 * Math.PI)
  }
  for (let i = 1; i <= 6; i++) {
    circle(0, 0, i * 100 * scale)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(0, -h)
  ctx.lineTo(0, h)
  ctx.moveTo(-w, 0)
  ctx.lineTo(w, 0)
  ctx.stroke()
  const cone = ctx.createRadialGradient(0, 0, 1, 0, 0, h * .59)
  cone.addColorStop(0, color + '30')
  cone.addColorStop(1, color + '00')
  ctx.fillStyle = cone
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, h, -2.44, -.7)
  ctx.fill()
  ctx.fillStyle = '#a5bcb1'
  for (let i = 0; i < scan.length; i += 2) {
    ctx.fillRect(scan[i] * scale - 1, scan[i + 1] * scale - 1, 2.4, 2.4)
  }
  ctx.fillStyle = color
  for (let i = 0; i < trail.length; i += 2) {
    ctx.globalAlpha = .2 + .65 * i / trail.length
    ctx.fillRect(trail[i] * scale - 1.5, trail[i + 1] * scale - 1.5, 3, 3)
  }
  ctx.globalAlpha = 1
  const [x, y] = point.map(n => n * scale)
  circle(x, y, 5)
  if (box) ctx.fill()
  ctx.strokeStyle = color
  circle(x, y, 9)
  ctx.stroke()
  ctx.font = '12px Menlo, monospace'
  const left = x > w / 2 - 76
  ctx.textAlign = left ? 'right' : 'left'
  ctx.fillText(box ? box[0] : 'estimate', x + (left ? -14 : 14), y + 4)
  ctx.fillStyle = '#ff8044'
  ctx.beginPath()
  ctx.moveTo(0, -10)
  ctx.lineTo(8, 8)
  ctx.lineTo(0, 5)
  ctx.lineTo(-8, 8)
  ctx.fill()
}

const scenes = [
  [0, 'In pursuit', 'The orange arrow is the robot. The green dot shows where it thinks the person is. The camera gives direction and LiDAR measures distance.'],
  [173, 'Behind the chair', 'The green box disappears. The amber circle is a prediction. Watch the right edge of the camera.'],
  [228, 'Found again', 'Same person, new number. The tracker assigned ID 301 and the appearance model recognized the match.'],
  [265, 'Behind the bin', 'The camera loses its match again. A bin can return a convincing distance reading, so the robot waits for a visual match.'],
  [342, 'Back in view', 'Now the tracker calls them 310. They’re heading straight for the robot.'],
  [414, 'Too close', 'Only legs fill the frame. The robot turns, but the person gets away. This is the pass I recreated in simulation below.']
]

function startReplay(frames) {
  video.controls = false
  document.querySelectorAll('.map, .camera .tag, .controls, #jump, #commentary').forEach(el => el.hidden = false)
  document.querySelector('.screen').classList.add('ready')
  let current = -1
  let next
  function render() {
    const t = video.currentTime
    const index = Math.min(Math.floor(t * 16), frames.length - 1)
    if (current === index) return
    current = index
    const frame = frames[index]
    const found = frame.box
    drawScan(frame)
    document.body.classList.toggle('lost', !found)
    box.hidden = !found
    if (found) {
      const [id, x1, y1, x2, y2, distance] = found
      box.style.left = x1 / 12.8 + '%'
      box.style.top = y1 / 7.2 + '%'
      box.style.width = (x2 - x1) / 12.8 + '%'
      box.style.height = (y2 - y1) / 7.2 + '%'
      box.classList.toggle('low', y2 > 635)
      box.firstElementChild.textContent = distance ? distance.toFixed(2) + ' m' : 'ID ' + id
    }
    state.textContent = found ? 'TRACKING  /  ID ' + found[0] : 'SEARCHING'
    seek.value = t
    seek.style.setProperty('--played', t / seek.max * 100 + '%')
    document.querySelector('#time').textContent = '00:' + String(Math.floor(t)).padStart(2, '0')
    const scene = scenes.findLast(([start]) => start <= index)
    moment.textContent = 'LAB REPLAY  /  ' + scene[1]
    commentary.textContent = scene[2]
    next = scenes[scenes.indexOf(scene) + 1]
    jump.textContent = !next ? 'Replay from start ↺' : index < 173 ? 'Jump to first loss →' :
      index < 228 || index >= 265 && index < 342 ? 'See the match →' : next[1] + ' →'
  }
  new ResizeObserver(() => {
    canvas.width = canvas.clientWidth * 2
    canvas.height = canvas.clientHeight * 2
    current = -1
    render()
  }).observe(canvas)
  let timer
  function tick() {
    render()
    if (!video.paused) timer = requestAnimationFrame(tick)
  }
  function updatePlayback() {
    document.body.classList.toggle('playing', !video.paused)
    play.setAttribute('aria-label', video.paused ? 'Play replay' : 'Pause replay')
  }
  function toggle() {
    if (video.paused) video.play().catch(updatePlayback)
    else video.pause()
  }
  video.addEventListener('play', updatePlayback)
  video.addEventListener('playing', () => {
    cancelAnimationFrame(timer)
    tick()
  })
  video.addEventListener('pause', () => {
    cancelAnimationFrame(timer)
    updatePlayback()
  })
  video.addEventListener('timeupdate', render)
  video.addEventListener('seeked', render)
  video.addEventListener('click', toggle)
  play.addEventListener('click', toggle)
  seek.addEventListener('input', () => {
    video.currentTime = Number(seek.value)
    render()
  })
  speed.addEventListener('click', () => {
    video.playbackRate = video.playbackRate === 2 ? .5 : video.playbackRate * 2
    speed.textContent = video.playbackRate + '×'
  })
  jump.addEventListener('click', () => {
    video.currentTime = next ? next[0] / 16 : 0
    render()
    video.play().catch(updatePlayback)
  })
  render()
}

// Basic local preview servers may not support byte ranges. A blob is seekable there.
async function prepareVideo() {
  const response = await fetch(video.src, { headers: { Range: 'bytes=0-0' } })
  if (response.status === 206) return
  if (!response.ok) throw new Error('Replay unavailable')
  video.src = URL.createObjectURL(await response.blob())
}

Promise.all([fetch('run.json').then(response => response.json()), prepareVideo()])
  .then(([frames]) => startReplay(frames)).catch(() => {
  state.textContent = 'CAMERA ONLY'
  video.controls = true
})
