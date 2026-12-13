import './style.css'
import { apiRequest, clearSession, getSession, saveSession } from './api.js'

const app = document.querySelector('#app')

// La estructura base es estática; los datos de la API se insertan con textContent.
app.innerHTML = `
  <!-- Cabecera principal con búsqueda en vivo y acceso desplegable para asesores. -->
  <header class="site-header">
    <a class="brand" href="/" aria-label="NexusReal, inicio">
      <span>Nexus<span class="brand-accent">Real</span></span>
    </a>

    <form id="header-search-form" class="header-search" role="search" aria-label="Buscar inmuebles">
      <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10.8" cy="10.8" r="6.8"></circle>
        <path d="m16 16 4.5 4.5"></path>
      </svg>
      <input
        id="catalog-search"
        name="search"
        type="search"
        placeholder="Busca por zona, dirección o título"
        autocomplete="off"
        aria-label="Busca inmuebles por zona, dirección o título"
      />
      <button id="clear-search" class="clear-search" type="button" aria-label="Limpiar búsqueda" hidden>×</button>
    </form>

    <button
      id="account-toggle"
      class="header-account-toggle"
      type="button"
      aria-expanded="false"
      aria-controls="account-panel"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="3.5"></circle>
        <path d="M5 20c.7-3.4 3.2-5.2 7-5.2s6.3 1.8 7 5.2"></path>
      </svg>
      <span id="account-toggle-label">Acceso asesores</span>
    </button>
  </header>

  <main>
    <!-- El panel conserva el inicio JWT y solo muestra publicación con sesión activa. -->
    <section id="account-panel" class="account-panel" aria-labelledby="account-title" hidden>
      <div class="account-heading">
        <p class="eyebrow">Acceso de asesores</p>
        <h2 id="account-title">Gestiona el catálogo de NexusReal</h2>
      </div>
      <form id="login-form" class="login-form">
        <label>
          Usuario
          <input name="username" autocomplete="username" required />
        </label>
        <label>
          Contraseña
          <input name="password" type="password" autocomplete="current-password" required />
        </label>
        <button class="button button-dark" type="submit">Iniciar sesión</button>
      </form>
      <div id="session-panel" class="session-panel" hidden>
        <p>Sesión activa. Las acciones de gestión dependen de tu rol.</p>
        <button id="logout-button" class="button button-outline" type="button">Cerrar sesión</button>
      </div>
      <p id="account-message" class="form-message" role="status" aria-live="polite"></p>

      <section id="publish-section" class="publish-section" aria-labelledby="publish-title" hidden>
        <div>
          <p class="eyebrow">Panel de gestión</p>
          <h2 id="publish-title">Publicar un inmueble</h2>
          <p>Disponible para usuarios con rol Gestor o Administrador.</p>
        </div>
        <form id="property-form" class="property-form">
          <label>
            Título
            <input name="titulo" maxlength="160" required />
          </label>
          <label>
            Tipo
            <select name="tipo" required>
              <option value="casa">Casa</option>
              <option value="departamento">Departamento</option>
              <option value="terreno">Terreno</option>
              <option value="local">Local comercial</option>
              <option value="oficina">Oficina</option>
              <option value="otro">Otro</option>
            </select>
          </label>
          <label>
            Operación
            <select name="operacion" required>
              <option value="venta">Venta</option>
              <option value="renta">Alquiler</option>
            </select>
          </label>
          <label>
            Ciudad
            <input name="ciudad" required />
          </label>
          <label class="wide-field">
            Dirección
            <input name="direccion" maxlength="255" required />
          </label>
          <label>
            Precio
            <input name="precio" type="number" min="0" step="0.01" required />
          </label>
          <label>
            Superficie (m²)
            <input name="superficie_m2" type="number" min="0" step="0.01" required />
          </label>
          <label>
            Habitaciones
            <input name="habitaciones" type="number" min="0" value="0" />
          </label>
          <label>
            Baños
            <input name="banos" type="number" min="0" value="0" />
          </label>
          <label>
            Estacionamientos
            <input name="estacionamientos" type="number" min="0" value="0" />
          </label>
          <label class="wide-field">
            Descripción
            <textarea name="descripcion" rows="4" required></textarea>
          </label>
          <button class="button button-accent" type="submit">Publicar inmueble</button>
        </form>
        <p id="publish-message" class="form-message" role="status" aria-live="polite"></p>
      </section>
    </section>

    <section id="catalogo" class="catalog-section" aria-labelledby="catalog-title">
      <div class="section-heading">
        <div>
          <h2 id="catalog-title" class="screen-reader-only">Inmuebles disponibles</h2>
        </div>
        <p id="catalog-status" class="catalog-status" role="status" aria-live="polite">Cargando inmuebles...</p>
      </div>

      <!-- Los filtros avanzados siguen disponibles sin competir con la búsqueda principal. -->
      <details class="filter-disclosure">
        <summary class="filter-disclosure-summary">Más filtros</summary>
        <form id="filter-form" class="filter-panel">
          <label>
            Ciudad
            <input name="ciudad" placeholder="Cualquier ciudad" />
          </label>
          <label>
            Tipo
            <select name="tipo">
              <option value="">Todos</option>
              <option value="casa">Casa</option>
              <option value="departamento">Departamento</option>
              <option value="terreno">Terreno</option>
              <option value="local">Local comercial</option>
              <option value="oficina">Oficina</option>
              <option value="otro">Otro</option>
            </select>
          </label>
          <label>
            Operación
            <select name="operacion">
              <option value="">Venta o alquiler</option>
              <option value="venta">Venta</option>
              <option value="renta">Alquiler</option>
            </select>
          </label>
          <label>
            Precio desde
            <input name="precio_min" type="number" min="0" step="0.01" placeholder="0" />
          </label>
          <label>
            Precio hasta
            <input name="precio_max" type="number" min="0" step="0.01" placeholder="Sin límite" />
          </label>
          <button class="button button-accent filter-submit" type="submit">Aplicar filtros</button>
        </form>
      </details>

      <!-- Las tarjetas se generan con datos de la API y muestran un placeholder si falta imagen. -->
      <div id="property-list" class="property-grid" aria-live="polite"></div>
      <p id="empty-state" class="empty-state" hidden>No se encontraron inmuebles disponibles con los filtros actuales.</p>
      <button id="load-more" class="button button-outline load-more" type="button" hidden>Cargar más</button>
    </section>
  </main>

  <footer class="site-footer">
    <span>NexusReal</span>
    <span>Plataforma de gestión y búsqueda inmobiliaria</span>
  </footer>
`

const accountPanel = document.querySelector('#account-panel')
const accountToggleButton = document.querySelector('#account-toggle')
const accountToggleLabel = document.querySelector('#account-toggle-label')
const headerSearchForm = document.querySelector('#header-search-form')
const headerSearchInput = document.querySelector('#catalog-search')
const clearSearchButton = document.querySelector('#clear-search')
const loginForm = document.querySelector('#login-form')
const sessionPanel = document.querySelector('#session-panel')
const accountMessage = document.querySelector('#account-message')
const filterForm = document.querySelector('#filter-form')
const propertyList = document.querySelector('#property-list')
const catalogStatus = document.querySelector('#catalog-status')
const emptyState = document.querySelector('#empty-state')
const loadMoreButton = document.querySelector('#load-more')
const publishSection = document.querySelector('#publish-section')
const propertyForm = document.querySelector('#property-form')
const publishMessage = document.querySelector('#publish-message')

let activeFilters = new URLSearchParams()
let currentPage = 1
let hasMore = false
let searchDebounce

function showMessage(element, message, kind = '') {
  element.textContent = message
  element.className = `form-message${kind ? ` ${kind}` : ''}`
}

function updateSessionUI() {
  const signedIn = Boolean(getSession()?.access)
  loginForm.hidden = signedIn
  sessionPanel.hidden = !signedIn
  publishSection.hidden = !signedIn
  accountToggleLabel.textContent = signedIn ? 'Panel de asesor' : 'Acceso asesores'
}

// Mantiene el filtro de búsqueda en la URL de catálogo sin interrumpir al escribir.
function applyHeaderSearch() {
  const search = headerSearchInput.value.trim()
  if (search) activeFilters.set('search', search)
  else activeFilters.delete('search')
  currentPage = 1
  loadProperties()
}

function addText(parent, tagName, className, text) {
  const element = document.createElement(tagName)
  if (className) element.className = className
  element.textContent = text
  parent.append(element)
  return element
}

function formatPrice(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return String(value)
  return new Intl.NumberFormat('es-EC', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatOperation(value) {
  if (value.toLowerCase() === 'renta') return 'Alquiler'
  if (value.toLowerCase() === 'venta') return 'Venta'
  return value
}

function createPropertyPlaceholder() {
  const placeholder = document.createElement('div')
  placeholder.className = 'property-placeholder'
  placeholder.setAttribute('aria-hidden', 'true')
  addText(placeholder, 'span', 'placeholder-mark', 'NR')
  addText(placeholder, 'span', 'placeholder-caption', 'Un espacio por descubrir')
  return placeholder
}

function createPropertyCard(property) {
  const card = document.createElement('article')
  card.className = 'property-card'
  const media = document.createElement('div')
  media.className = 'property-media'

  const imageUrl = property.imagenes?.[0]?.url
  if (imageUrl) {
    let parsedUrl
    try {
      parsedUrl = new URL(imageUrl)
    } catch (error) {
      if (!(error instanceof TypeError)) throw error
    }

    if (parsedUrl && ['https:', 'http:'].includes(parsedUrl.protocol)) {
      const image = document.createElement('img')
      image.className = 'property-image'
      image.src = parsedUrl.href
      image.alt = property.imagenes[0].descripcion || property.titulo
      image.loading = 'lazy'
      image.addEventListener('error', () => image.replaceWith(createPropertyPlaceholder()), { once: true })
      media.append(image)
    }
  }

  if (!media.hasChildNodes()) media.append(createPropertyPlaceholder())

  const content = document.createElement('div')
  content.className = 'property-content'
  const badges = document.createElement('div')
  badges.className = 'property-badges'
  addText(badges, 'span', 'badge', formatOperation(property.operacion))
  addText(badges, 'span', 'badge badge-muted', property.tipo)
  content.append(badges)
  addText(content, 'h3', 'property-title', property.titulo)
  addText(content, 'p', 'property-location', `${property.ciudad} · ${property.direccion}`)
  addText(content, 'p', 'property-price', formatPrice(property.precio))
  const details = document.createElement('details')
  details.className = 'property-details-panel'
  addText(details, 'summary', 'property-details-toggle', 'Ver detalles')
  const detailsBody = document.createElement('div')
  detailsBody.className = 'property-details-body'
  addText(
    detailsBody,
    'p',
    'property-facts',
    `${property.superficie_m2} m² · ${property.habitaciones} habitaciones · ${property.banos} baños`,
  )
  addText(detailsBody, 'p', 'property-description', property.descripcion || 'Sin descripción disponible.')
  details.append(detailsBody)
  content.append(details)
  card.append(media)
  card.append(content)
  return card
}

async function loadProperties({ append = false } = {}) {
  // Expone la carga y evita mostrar resultados anteriores al cambiar de filtro.
  catalogStatus.setAttribute('role', 'status')
  catalogStatus.className = 'catalog-status is-loading'
  catalogStatus.textContent = 'Cargando inmuebles...'
  propertyList.setAttribute('aria-busy', 'true')
  emptyState.hidden = true
  loadMoreButton.hidden = true
  if (!append) propertyList.replaceChildren()

  const params = new URLSearchParams(activeFilters)
  params.set('page', String(append ? currentPage + 1 : 1))

  try {
    const data = await apiRequest(`/inmuebles/?${params.toString()}`)
    const properties = Array.isArray(data) ? data : data.results
    properties.forEach((property) => propertyList.append(createPropertyCard(property)))

    currentPage = Number(params.get('page'))
    hasMore = Boolean(data.next)
    catalogStatus.className = 'catalog-status'
    catalogStatus.textContent = `${data.count ?? properties.length} resultado${(data.count ?? properties.length) === 1 ? '' : 's'}`
    emptyState.hidden = propertyList.childElementCount > 0
    loadMoreButton.hidden = !hasMore
  } catch (error) {
    if (!append) propertyList.replaceChildren()
    catalogStatus.setAttribute('role', 'alert')
    catalogStatus.className = 'catalog-status is-error'
    catalogStatus.textContent = `No se pudieron cargar los inmuebles. Comprueba la conexión o la API e inténtalo de nuevo: ${error.message}`
    emptyState.hidden = true
  } finally {
    propertyList.setAttribute('aria-busy', 'false')
  }
}

accountToggleButton.addEventListener('click', () => {
  accountPanel.hidden = !accountPanel.hidden
  accountToggleButton.setAttribute('aria-expanded', String(!accountPanel.hidden))
})

headerSearchInput.addEventListener('input', () => {
  clearSearchButton.hidden = !headerSearchInput.value
  window.clearTimeout(searchDebounce)
  searchDebounce = window.setTimeout(applyHeaderSearch, 300)
})

headerSearchForm.addEventListener('submit', (event) => {
  event.preventDefault()
  window.clearTimeout(searchDebounce)
  applyHeaderSearch()
})

clearSearchButton.addEventListener('click', () => {
  headerSearchInput.value = ''
  clearSearchButton.hidden = true
  window.clearTimeout(searchDebounce)
  applyHeaderSearch()
  headerSearchInput.focus()
})

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  const submitButton = loginForm.querySelector('button[type="submit"]')
  submitButton.disabled = true
  showMessage(accountMessage, 'Validando acceso…')

  const formData = new FormData(loginForm)
  try {
    const tokens = await apiRequest('/token/', {
      method: 'POST',
      auth: false,
      body: {
        username: formData.get('username'),
        password: formData.get('password'),
      },
    })
    saveSession(tokens)
    updateSessionUI()
    loginForm.reset()
    showMessage(accountMessage, 'Sesión iniciada correctamente.', 'success')
    await loadProperties()
  } catch (error) {
    showMessage(accountMessage, error.message, 'error')
  } finally {
    submitButton.disabled = false
  }
})

document.querySelector('#logout-button').addEventListener('click', () => {
  clearSession()
  updateSessionUI()
  showMessage(accountMessage, 'Has cerrado sesión.')
  loadProperties()
})

filterForm.addEventListener('submit', (event) => {
  event.preventDefault()
  activeFilters = new URLSearchParams()
  if (headerSearchInput.value.trim()) activeFilters.set('search', headerSearchInput.value.trim())
  for (const [key, value] of new FormData(filterForm).entries()) {
    if (String(value).trim()) activeFilters.set(key, String(value).trim())
  }
  currentPage = 1
  loadProperties()
})

loadMoreButton.addEventListener('click', () => {
  if (hasMore) loadProperties({ append: true })
})

propertyForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  const submitButton = propertyForm.querySelector('button[type="submit"]')
  submitButton.disabled = true
  showMessage(publishMessage, 'Publicando inmueble…')

  const formData = new FormData(propertyForm)
  const payload = Object.fromEntries(formData.entries())
  for (const field of ['habitaciones', 'banos', 'estacionamientos']) {
    payload[field] = Number(payload[field] || 0)
  }

  try {
    await apiRequest('/inmuebles/', { method: 'POST', body: payload })
    propertyForm.reset()
    showMessage(publishMessage, 'Inmueble publicado correctamente.', 'success')
    currentPage = 1
    await loadProperties()
  } catch (error) {
    showMessage(publishMessage, error.message, 'error')
  } finally {
    submitButton.disabled = false
  }
})

window.addEventListener('nexusreal:session-expired', () => {
  updateSessionUI()
  showMessage(accountMessage, 'Tu sesión expiró. Inicia sesión nuevamente.', 'error')
})

updateSessionUI()
loadProperties()
