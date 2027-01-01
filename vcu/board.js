import {
  WebGLRenderer, OrthographicCamera, Scene, Vector3, HemisphereLight, DirectionalLight,
  PCFShadowMap, GLTFLoader, OrbitControls
} from './three.min.js'

const viewer = document.querySelector('#viewer')
const canvas = viewer.querySelector('canvas')
const still = document.querySelector('#still')
const hint = document.querySelector('#hint')
const revisions = document.querySelector('.revisions')
const switches = document.querySelector('#indicators')
const tools = document.querySelector('.tools')
const fuses = document.querySelector('#fuses')
const revision = document.querySelector('#revision')

const scene = new Scene()
const camera = new OrthographicCamera(-1, 1, 1, -1, .01, 1)
const controls = new OrbitControls(camera, canvas)
controls.enablePan = false
controls.minZoom = .75
controls.maxZoom = 7
const renderer = canvas.getContext('webgl2', { alpha: true, antialias: true }) &&
  new WebGLRenderer({ canvas, antialias: true, alpha: true })

const boards = new Map()
let board
let version
let focus = 'all'

function render() {
  if (!board) return
  renderer.render(scene, camera)
  document.querySelector('#out').disabled = camera.zoom <= controls.minZoom
  document.querySelector('#in').disabled = camera.zoom >= controls.maxZoom
}

function fit() {
  const aspect = viewer.clientWidth / viewer.clientHeight
  const half = Math.max(.077, .083 / aspect)
  camera.top = half
  camera.bottom = -half
  camera.right = half * aspect
  camera.left = -camera.right
  camera.updateProjectionMatrix()
  renderer.setSize(viewer.clientWidth, viewer.clientHeight, false)
  render()
}

function zoom(multiplier) {
  camera.zoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, camera.zoom * multiplier))
  camera.updateProjectionMatrix()
  render()
}

function lightLED() {
  for (const button of switches.children) {
    const on = focus === button.value
    board.getObjectByName(button.value).material.emissive.setHex(on ? 0xb6ff04 : 0)
    button.setAttribute('aria-pressed', on)
  }
}

// Coordinates are in meters from the center of the board, with Y up.
function show(part) {
  focus = part
  lightLED()
  const leds = ['D2', 'D3', 'D4', 'D5']
  const index = leds.indexOf(part)
  if (index >= 0) {
    controls.target.set(-.034, .006, .047)
    camera.position.set(-.05, .155, .24)
    camera.zoom = 4.6
    hint.textContent = part + ' · ' + switches.children[index].lastChild.textContent
  } else if (part === 'fuses') {
    controls.target.set(0, .002, -.045)
    camera.position.set(0, .24, -.02)
    camera.zoom = 4.4
    hint.textContent = 'F1–F6 · Switch revisions'
  } else {
    controls.target.set(0, .004, 0)
    camera.position.set(-.1, .223, .17)
    camera.zoom = 1
    hint.textContent = '↻  Drag to rotate'
  }
  fuses.textContent = part === 'fuses' ? 'Full board ↗' : 'Compare fuse sizes ↗'
  camera.updateProjectionMatrix()
  controls.update()
  render()
}

async function loadBoard(id) {
  const response = await fetch('v' + id + '.glb.gz')
  if (!response.ok) throw new Error('Model unavailable')
  const file = await response.arrayBuffer()
  // A host may send the file with Content-Encoding: gzip, which the browser decodes.
  const bytes = new Uint8Array(file)[0] === 0x1f
    ? await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : file
  const model = await new GLTFLoader().parseAsync(bytes, '')
  model.scene.traverse(node => {
    if (node.isMesh) {
      node.castShadow = node.name !== 'mask'
      node.receiveShadow = true
    }
  })
  return model.scene
}

async function select(id) {
  version = id
  for (const button of revisions.children) button.setAttribute('aria-pressed', button.value === id)
  revision.textContent = id === '1' ? 'REV 01  /  JAN 2026  ·  0402 fuses' : 'REV 02  /  FEB 2026  ·  1206 fuses'
  still.src = 'v' + id + '.webp'
  still.alt = 'Revision ' + id + ' with an ESP32-S3, four relays and four green status LEDs.'
  if (!renderer) {
    hint.textContent = 'Static view · WebGL unavailable'
    return
  }
  viewer.setAttribute('aria-busy', 'true')
  try {
    if (!boards.has(id)) boards.set(id, loadBoard(id))
    const model = await boards.get(id)
    if (version !== id) return
    if (board) scene.remove(board)
    board = model
    scene.add(board)
    lightLED()
    canvas.hidden = tools.hidden = fuses.hidden = switches.parentElement.hidden = false
    still.hidden = true
    if (focus === 'all') hint.textContent = '↻  Drag to rotate'
    render()
  } catch {
    boards.delete(id)
    if (version !== id) return
    canvas.hidden = tools.hidden = fuses.hidden = switches.parentElement.hidden = true
    still.hidden = false
    hint.textContent = 'Static view · 3D unavailable'
  } finally {
    if (version === id) viewer.removeAttribute('aria-busy')
  }
}

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const light = new DirectionalLight(0xfff8ed, 2.3)
  light.position.set(-.09, .2, .07)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  Object.assign(light.shadow.camera, { left: -.09, right: .09, top: .09, bottom: -.09, near: .05, far: .4 })
  light.shadow.normalBias = .00012
  const rim = new DirectionalLight(0xe2ecff, 1.5)
  rim.position.set(1, -.5, -1)
  scene.add(new HemisphereLight(0xf5faff, 0xd2dfed, 1.65), light, rim)
  camera.position.set(-.1, .223, .17)
  controls.target.set(0, .004, 0)
  controls.update()
  controls.addEventListener('change', render)
  new ResizeObserver(fit).observe(viewer)
  fit()
  hint.textContent = 'Loading 3D…'
}

revisions.hidden = false
for (const button of revisions.children) button.addEventListener('click', () => select(button.value))
for (const button of switches.children) {
  button.addEventListener('click', () => show(focus === button.value ? 'all' : button.value))
}
fuses.addEventListener('click', () => show(focus === 'fuses' ? 'all' : 'fuses'))
document.querySelector('#reset').addEventListener('click', () => show('all'))
document.querySelector('#in').addEventListener('click', () => zoom(1.35))
document.querySelector('#out').addEventListener('click', () => zoom(1 / 1.35))
canvas.addEventListener('keydown', event => {
  const offset = new Vector3().subVectors(camera.position, controls.target)
  const axis = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
  switch (event.key) {
    case 'ArrowLeft': offset.applyAxisAngle(camera.up, -.15); break
    case 'ArrowRight': offset.applyAxisAngle(camera.up, .15); break
    case 'ArrowUp': offset.applyAxisAngle(axis, -.15); break
    case 'ArrowDown': offset.applyAxisAngle(axis, .15); break
    case 'Home': show('all'); break
    case '+': case '=': zoom(1.35); break
    case '-': zoom(1 / 1.35); break
    default: return
  }
  event.preventDefault()
  if (event.key.startsWith('Arrow')) {
    camera.position.copy(controls.target).add(offset)
    controls.update()
  }
})
select('2')
