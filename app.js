// === ESTADO GLOBAL DE LA APLICACIÓN ===
let db = null; // Instancia de Firebase Firestore
let isOnline = false;
let books = [];
let activeBook = null;
let readerOpen = false;
let currentSheet = 0;
let totalSheets = 0;

// Credenciales y Claves
let geminiApiKey = localStorage.getItem('gemini_api_key') || '';
let firebaseConfig = null;
try {
  const savedFb = localStorage.getItem('firebase_config');
  if (savedFb) firebaseConfig = JSON.parse(savedFb);
} catch (e) {
  console.error("Error al cargar config de Firebase:", e);
}

// Historial del Chat (en memoria solamente)
let chatMessages = [
  { role: 'model', parts: [{ text: "¡Hola! Soy tu asistente de poesía. Puedo ayudarte a sugerir rimas, estructurar estrofas, pulir tus versos o inspirarte con nuevas metáforas. ¿En qué poema estamos trabajando hoy?" }] }
];

// === REFERENCIAS DOM ===
const DOM = {
  // Secciones principales
  sectionLibrary: document.getElementById('section-library'),
  sectionManageBook: document.getElementById('section-manage-book'),
  sectionAddPoem: document.getElementById('section-add-poem'),
  
  // Botones y enlaces de navegación
  btnHeaderLogo: document.getElementById('btn-header-logo'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  syncStatusBadge: document.getElementById('sync-status-badge'),
  btnCreateBook: document.getElementById('btn-create-book'),
  btnAddSharedBook: document.getElementById('btn-add-shared-book'),
  cardAddBookTrigger: document.getElementById('card-add-book-trigger'),
  btnBackToLibrary: document.getElementById('btn-back-to-library'),
  btnReadBookTrigger: document.getElementById('btn-read-book-trigger'),
  btnAddPoemTrigger: document.getElementById('btn-add-poem-trigger'),
  btnCancelPoem: document.getElementById('btn-cancel-poem'),
  btnCancelPoemAction: document.getElementById('btn-cancel-poem-action'),
  
  // Grid de libros
  booksGrid: document.getElementById('books-grid'),
  
  // Gestión de libro
  manageBookCover: document.getElementById('manage-book-cover'),
  inputEditBookTitle: document.getElementById('input-edit-book-title'),
  btnSaveBookTitle: document.getElementById('btn-save-book-title'),
  inputEditBookCoverPrompt: document.getElementById('input-edit-book-cover-prompt'),
  btnGenerateCoverIa: document.getElementById('btn-generate-cover-ia'),
  inputEditBookCoverFile: document.getElementById('input-edit-book-cover-file'),
  btnUploadCoverTrigger: document.getElementById('btn-upload-cover-trigger'),
  labelShareCode: document.getElementById('label-share-code'),
  btnCopyShareCode: document.getElementById('btn-copy-share-code'),
  btnDeleteBook: document.getElementById('btn-delete-book'),
  groupShareBook: document.getElementById('group-share-book'),
  poemsListContainer: document.getElementById('poems-list-container'),
  poemsCountBadge: document.getElementById('poems-count-badge'),
  
  // Agregar Poema Form
  inputPoemTitle: document.getElementById('input-poem-title'),
  inputPoemBody: document.getElementById('input-poem-body'),
  inputPoemAuthor: document.getElementById('input-poem-author'),
  btnGeneratePoemTitleIa: document.getElementById('btn-generate-poem-title-ia'),
  btnSavePoemAction: document.getElementById('btn-save-poem-action'),
  
  // Lector 3D
  readerOverlay: document.getElementById('reader-overlay'),
  btnCloseReader: document.getElementById('btn-close-reader'),
  book3dPages: document.getElementById('book-3d-pages'),
  btnPrevPage: document.getElementById('btn-prev-page'),
  btnNextPage: document.getElementById('btn-next-page'),
  readerPageIndicator: document.getElementById('reader-page-indicator'),
  
  // Chat Widget
  chatWidget: document.getElementById('chat-widget'),
  chatWindow: document.getElementById('chat-window'),
  btnToggleChat: document.getElementById('btn-toggle-chat'),
  btnCloseChat: document.getElementById('btn-close-chat'),
  chatMessagesContainer: document.getElementById('chat-messages-container'),
  inputChatMessage: document.getElementById('input-chat-message'),
  btnSendChatMessage: document.getElementById('btn-send-chat-message'),
  
  // Modales
  modalCreateBook: document.getElementById('modal-create-book'),
  btnCloseCreateBookModal: document.getElementById('btn-close-create-book-modal'),
  btnCancelCreateBook: document.getElementById('btn-cancel-create-book'),
  btnSubmitCreateBook: document.getElementById('btn-submit-create-book'),
  inputNewBookTitle: document.getElementById('input-new-book-title'),
  inputNewBookCoverPrompt: document.getElementById('input-new-book-cover-prompt'),
  inputNewBookCoverFile: document.getElementById('input-new-book-cover-file'),
  
  modalJoinShared: document.getElementById('modal-join-shared'),
  btnCloseJoinModal: document.getElementById('btn-close-join-modal'),
  btnCancelJoin: document.getElementById('btn-cancel-join'),
  btnSubmitJoin: document.getElementById('btn-submit-join'),
  inputSharedCode: document.getElementById('input-shared-code'),
  
  modalSettings: document.getElementById('modal-settings'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  btnSaveSettings: document.getElementById('btn-save-settings'),
  btnClearSettings: document.getElementById('btn-clear-settings'),
  inputSettingsGeminiKey: document.getElementById('input-settings-gemini-key'),
  fbApiKey: document.getElementById('fb-apiKey'),
  fbProjectId: document.getElementById('fb-projectId'),
  fbAuthDomain: document.getElementById('fb-authDomain'),
  fbAppId: document.getElementById('fb-appId'),
};

// === CARGA INICIAL Y CONFIGURACIÓN DE FIREBASE ===

function initApp() {
  setupEventListeners();
  loadSettingsUIValues();
  
  // Intentar inicializar Firebase
  if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
    try {
      // Evitar inicializar dos veces
      if (firebase.apps.length === 0) {
        firebase.initializeApp(firebaseConfig);
      }
      db = firebase.firestore();
      isOnline = true;
      DOM.syncStatusBadge.className = "status-badge online";
      DOM.syncStatusBadge.querySelector('.status-text').textContent = "Modo Online";
    } catch (e) {
      console.error("Error al inicializar Firebase. Cayendo a Modo Local:", e);
      fallbackToLocalMode();
    }
  } else {
    fallbackToLocalMode();
  }

  loadBooks();
}

function fallbackToLocalMode() {
  isOnline = false;
  db = null;
  DOM.syncStatusBadge.className = "status-badge local";
  DOM.syncStatusBadge.querySelector('.status-text').textContent = "Modo Local";
}

function loadSettingsUIValues() {
  DOM.inputSettingsGeminiKey.value = geminiApiKey;
  if (firebaseConfig) {
    DOM.fbApiKey.value = firebaseConfig.apiKey || '';
    DOM.fbProjectId.value = firebaseConfig.projectId || '';
    DOM.fbAuthDomain.value = firebaseConfig.authDomain || '';
    DOM.fbAppId.value = firebaseConfig.appId || '';
  }
}

// === GESTIÓN DE SECCIONES (SPA) ===

function showSection(section) {
  DOM.sectionLibrary.classList.remove('active');
  DOM.sectionManageBook.classList.remove('active');
  DOM.sectionAddPoem.classList.remove('active');
  
  section.classList.add('active');
}

// === PERSISTENCIA Y CARGA DE DATOS ===

// Guardar libros locales
function saveLocalBooks() {
  const localBooks = books.filter(b => !b.shared);
  localStorage.setItem('poemas_books', JSON.stringify(localBooks));
}

// Guardar IDs de libros compartidos que el usuario ha agregado
function getSharedBookIds() {
  try {
    const ids = localStorage.getItem('shared_book_ids');
    return ids ? JSON.parse(ids) : [];
  } catch (e) {
    return [];
  }
}

function addSharedBookId(id) {
  const ids = getSharedBookIds();
  if (!ids.includes(id)) {
    ids.push(id);
    localStorage.setItem('shared_book_ids', JSON.stringify(ids));
  }
}

function removeSharedBookId(id) {
  const ids = getSharedBookIds().filter(x => x !== id);
  localStorage.setItem('shared_book_ids', JSON.stringify(ids));
}

// Cargar todos los libros (Locales + Sincronizados)
function loadBooks() {
  books = [];
  
  // 1. Cargar libros locales
  try {
    const savedLocal = localStorage.getItem('poemas_books');
    if (savedLocal) {
      const parsed = JSON.parse(savedLocal);
      books.push(...parsed);
    }
  } catch (e) {
    console.error("Error cargando libros locales:", e);
  }
  
  // 2. Si estamos online, subscribirse a libros compartidos
  if (isOnline && db) {
    const sharedIds = getSharedBookIds();
    
    if (sharedIds.length === 0) {
      renderLibrary();
    } else {
      let loadedCount = 0;
      sharedIds.forEach(id => {
        db.collection('books').doc(id).onSnapshot(doc => {
          if (doc.exists) {
            const fbBook = doc.data();
            fbBook.id = doc.id;
            fbBook.shared = true;
            
            // Reemplazar o agregar en el array en memoria
            const index = books.findIndex(b => b.id === doc.id);
            if (index !== -1) {
              books[index] = fbBook;
            } else {
              books.push(fbBook);
            }
            
            // Si el libro activo es este, actualizar interfaz de gestión
            if (activeBook && activeBook.id === doc.id) {
              activeBook = fbBook;
              renderManageBook();
              if (readerOpen) {
                renderReaderPages();
              }
            }
            
            renderLibrary();
          } else {
            // El libro compartido ya no existe en el servidor
            removeSharedBookId(id);
            books = books.filter(b => b.id !== id);
            renderLibrary();
          }
          
          loadedCount++;
          if (loadedCount >= sharedIds.length) {
            renderLibrary();
          }
        }, err => {
          console.error(`Error al subscribirse al libro compartido ${id}:`, err);
          loadedCount++;
          if (loadedCount >= sharedIds.length) {
            renderLibrary();
          }
        });
      });
    }
  } else {
    // Si estamos offline pero tenemos IDs compartidos guardados, mostrarlos como inactivos/offline
    const sharedIds = getSharedBookIds();
    sharedIds.forEach(id => {
      // Comprobar si ya está en memoria (de sesiones anteriores, aunque localStorage no los guarde por defecto)
      // Si no, podemos poner un placeholder de libro compartido offline
      const exists = books.some(b => b.id === id);
      if (!exists) {
        books.push({
          id: id,
          title: "Libro compartido (Sin conexión)",
          cover: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=387&auto=format&fit=crop",
          author: "Desconocido",
          shared: true,
          offlinePlaceholder: true,
          poems: []
        });
      }
    });
    renderLibrary();
  }
}

// === GENERACIÓN DE PORTADAS (POLLINATIONS AI) ===

async function generateCoverImageUrl(prompt) {
  const cleanPrompt = prompt.trim() || "un hermoso e inspirador libro de poesia, diseno minimalista elegante";
  const enhancedPrompt = `${cleanPrompt}, elegant poetry book cover art, artistic style, masterpiece, high quality, book layout`;
  
  // Usar Pollinations AI (completamente libre, sin API key)
  const seed = Math.floor(Math.random() * 1000000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=512&height=768&nologo=true&seed=${seed}`;
  
  try {
    // Para persistir la imagen en offline y evitar caídas de links,
    // intentamos convertirla a Base64.
    const base64Img = await urlToBase64(url);
    return base64Img;
  } catch (e) {
    console.error("Error al convertir imagen de IA a Base64, usando la URL directa:", e);
    return url; // Retorna la URL directa si falla
  }
}

async function urlToBase64(url) {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Subida de imagen local (conversión a Base64)
function handleCoverImageUpload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// === INTEGRACIÓN CON LA API DE GEMINI ===

// Helper para llamar a Gemini
async function callGemini(systemPrompt, userPrompt) {
  if (!geminiApiKey) {
    throw new Error("API_KEY_MISSING");
  }
  
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`;
  
  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: systemPrompt + "\n\n" + userPrompt }
        ]
      }
    ]
  };
  
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || "HTTP_ERROR");
  }
  
  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

// Generar Título del Poema con IA
async function generatePoemTitleWithIA(poemBody) {
  const systemPrompt = "Eres un refinado crítico literario. Analiza el poema del usuario y sugiere un título poético, corto, elegante y sugerente (máximo 4 palabras). Responde ÚNICAMENTE con el título, sin comillas, sin explicaciones y sin texto adicional.";
  
  try {
    const title = await callGemini(systemPrompt, poemBody);
    return title.trim().replace(/^["']|["']$/g, ''); // Limpiar comillas extras
  } catch (error) {
    console.error("Error al generar título con IA:", error);
    if (error.message === "API_KEY_MISSING") {
      alert("Por favor, configura tu API Key de Gemini en los Ajustes para usar esta función.");
    } else {
      alert("No se pudo generar el título con IA. Revisa tu API Key o conexión.");
    }
    return null;
  }
}

// Chat de Asistente Poético
async function getPoeticAssistantResponse(userMsg) {
  const systemPrompt = "Eres 'Musa Poética', un asistente de Inteligencia Artificial especializado exclusivamente en el noble arte de la poesía. Tu propósito es ayudar al usuario a escribir, corregir, estructurar o mejorar poemas. Mantén tus respuestas inspiradoras, poéticas, constructivas y concisas. Sugiere rimas, métricas o figuras literarias cuando sea apropiado. Si el usuario te habla de temas no poéticos, redirige la conversación amablemente hacia la poesía. Nunca almacenes ni recuerdes conversaciones pasadas fuera de esta sesión en memoria.";
  
  // Agregar el mensaje al historial local en memoria
  chatMessages.push({ role: 'user', parts: [{ text: userMsg }] });
  
  try {
    if (!geminiApiKey) {
      // Simulación (Mock) para que la app sea funcional si no hay API Key
      return simulatePoeticResponse(userMsg);
    }
    
    // Crear payload con historial para que recuerde la conversación actual
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`;
    
    const payload = {
      contents: chatMessages,
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      }
    };
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error("HTTP_ERROR");
    }
    
    const data = await response.json();
    const assistantText = data.candidates[0].content.parts[0].text;
    
    // Agregar respuesta al historial
    chatMessages.push({ role: 'model', parts: [{ text: assistantText }] });
    return assistantText;
  } catch (e) {
    console.error("Error en chat de IA:", e);
    // Eliminar el último mensaje del usuario para no corromper el historial si falló
    chatMessages.pop();
    return "Lo siento, ha ocurrido un error al conectar con mi inspiración. Por favor, asegúrate de que tu Gemini API Key sea válida en el panel de Ajustes.";
  }
}

function simulatePoeticResponse(msg) {
  const lowerMsg = msg.toLowerCase();
  let reply = "";
  
  if (lowerMsg.includes("rima") || lowerMsg.includes("rimar")) {
    reply = "El arte de rimar es tejer música con palabras. Para una rima consonante (identidad de sonidos), busca terminar tus versos con fonemas idénticos como 'viento' y 'sentimiento'. Si buscas algo más sutil, la rima asonante solo comparte vocales, como 'mar' y 'cristal'. ¿Qué palabras te gustaría rimar?";
  } else if (lowerMsg.includes("triste") || lowerMsg.includes("soledad") || lowerMsg.includes("melancolia")) {
    reply = "La tristeza es un suelo fértil para la lírica. Escribe sobre ella usando metáforas frías: la lluvia contra el cristal, una sombra que se alarga, o un eco vacío. Prueba a plasmar tu sentir en un cuarteto de versos melancólicos. Escribe un verso y yo te ayudo con el siguiente.";
  } else if (lowerMsg.includes("amor") || lowerMsg.includes("pasion")) {
    reply = "El amor es el motor eterno del verso. Evita los clichés tradicionales e intenta describir el amor a través de sensaciones cotidianas o elementos de la naturaleza: la calidez de la madera, el primer rayo de sol tras la tormenta o el fluir del agua. ¿Cómo se siente tu amor hoy?";
  } else {
    reply = "Tus palabras despiertan la musa que habita en mí. Como asistente poético, te sugiero que te concentres en las imágenes sensoriales: lo que se huele, se toca y se oye en tu poema. Cuéntame, ¿cuál es el tema principal de tu poema o qué versos has escrito hasta ahora?";
  }
  
  chatMessages.push({ role: 'model', parts: [{ text: reply }] });
  return reply;
}

// === INTERFAZ 1: RENDER DE BIBLIOTECA ===

function renderLibrary() {
  // Limpiar grilla pero mantener el disparador de crear libro
  DOM.booksGrid.innerHTML = '';
  
  books.forEach(book => {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.dataset.id = book.id;
    
    let badgeHTML = '';
    if (book.shared) {
      badgeHTML = `
        <div class="book-card-shared-badge">
          <span>👥</span>
          <span>Compartido</span>
        </div>
      `;
    }
    
    card.innerHTML = `
      <div class="book-card-cover-wrapper">
        <img class="book-card-cover" src="${book.cover}" alt="Portada" onerror="this.src='https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=387&auto=format&fit=crop'">
        ${badgeHTML}
      </div>
      <div class="book-card-title">${book.title}</div>
      <div class="book-card-author">${book.shared ? 'Colectivo' : (book.author || 'Autor Anónimo')}</div>
    `;
    
    card.addEventListener('click', () => {
      selectBook(book.id);
    });
    
    DOM.booksGrid.appendChild(card);
  });
  
  // Agregar de nuevo el card disparador de crear libro
  DOM.booksGrid.appendChild(DOM.cardAddBookTrigger);
}

// === INTERFAZ 2: GESTIÓN DE LIBRO ===

function selectBook(id) {
  activeBook = books.find(b => b.id === id);
  if (!activeBook) return;
  
  renderManageBook();
  showSection(DOM.sectionManageBook);
}

function renderManageBook() {
  DOM.manageBookCover.src = activeBook.cover;
  DOM.inputEditBookTitle.value = activeBook.title;
  
  if (activeBook.shared) {
    DOM.labelShareCode.textContent = activeBook.id;
    DOM.groupShareBook.style.display = 'block';
  } else {
    DOM.groupShareBook.style.display = 'none';
  }

  renderPoemsList();
}

function renderPoemsList() {
  if (!activeBook) return;
  const poems = activeBook.poems || [];
  const container = DOM.poemsListContainer;
  const badge = DOM.poemsCountBadge;

  badge.textContent = poems.length === 0 ? 'Sin poemas aún' :
    poems.length === 1 ? '1 poema' : `${poems.length} poemas`;

  container.innerHTML = '';

  if (poems.length === 0) {
    container.innerHTML = `<div class="poem-list-empty">Este libro aún no tiene poemas. ¡Agrega el primero!</div>`;
    return;
  }

  poems.forEach((poem, index) => {
    const row = document.createElement('div');
    row.className = 'poem-list-row';
    row.innerHTML = `
      <span class="poem-list-number">${index + 1}</span>
      <div class="poem-list-info">
        <div class="poem-list-title">${escapeHtml(poem.title || 'Sin Título')}</div>
        <div class="poem-list-author">Por: ${escapeHtml(poem.author || 'Anónimo')}</div>
      </div>
      <div class="poem-list-actions">
        <button class="btn-delete-poem" data-poem-id="${poem.id}" title="Eliminar poema">
          🗑️ Eliminar
        </button>
      </div>
    `;
    row.querySelector('.btn-delete-poem').addEventListener('click', () => deletePoem(poem.id));
    container.appendChild(row);
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}

async function deletePoem(poemId) {
  if (!activeBook) return;
  const poem = (activeBook.poems || []).find(p => p.id === poemId);
  if (!poem) return;

  if (!confirm(`¿Eliminar el poema "${poem.title}"? Esta acción no se puede deshacer.`)) return;

  const updatedPoems = activeBook.poems.filter(p => p.id !== poemId);
  await saveBookDetails({ poems: updatedPoems });
}

// Guardar cambios del libro (Título, Portada)
async function saveBookDetails(updates) {
  if (!activeBook) return;
  
  Object.assign(activeBook, updates);
  
  if (activeBook.shared && isOnline && db) {
    // Sincronizar en Firebase
    try {
      await db.collection('books').doc(activeBook.id).update({
        ...updates,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) {
      console.error("Error al actualizar libro en Firebase:", e);
      alert("Error al guardar cambios en la nube. Revisa tu conexión.");
    }
  } else {
    // Actualizar libro localmente
    const index = books.findIndex(b => b.id === activeBook.id);
    if (index !== -1) {
      books[index] = activeBook;
    }
    saveLocalBooks();
    renderLibrary();
    renderManageBook();
  }
}

// Compartir un libro local (Subirlo a Firebase y convertirlo en compartido)
async function shareActiveBook() {
  if (!activeBook) return;
  
  if (!isOnline || !db) {
    alert("Para compartir libros debes configurar Firebase primero en los Ajustes.");
    openModal(DOM.modalSettings);
    return;
  }
  
  if (activeBook.shared) {
    alert("Este libro ya está compartido.");
    return;
  }
  
  DOM.btnSaveBookTitle.disabled = true;
  DOM.btnSaveBookTitle.innerHTML = `<span class="spinner"></span> Compartiendo...`;
  
  try {
    // 1. Subir documento a Firebase
    const docRef = await db.collection('books').add({
      title: activeBook.title,
      cover: activeBook.cover,
      author: activeBook.author || 'Autor Anónimo',
      poems: activeBook.poems || [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    const oldId = activeBook.id;
    
    // 2. Marcar en memoria como compartido y actualizar ID
    activeBook.shared = true;
    activeBook.id = docRef.id;
    
    // Eliminar de los libros locales guardados
    books = books.filter(b => b.id !== oldId);
    saveLocalBooks();
    
    // Agregar ID a sharedBookIds en localStorage
    addSharedBookId(docRef.id);
    
    // Iniciar el listener de Firestore para este nuevo libro compartido
    db.collection('books').doc(docRef.id).onSnapshot(doc => {
      if (doc.exists) {
        const fbBook = doc.data();
        fbBook.id = doc.id;
        fbBook.shared = true;
        
        const index = books.findIndex(b => b.id === doc.id);
        if (index !== -1) {
          books[index] = fbBook;
        } else {
          books.push(fbBook);
        }
        
        if (activeBook && activeBook.id === doc.id) {
          activeBook = fbBook;
          renderManageBook();
          if (readerOpen) renderReaderPages();
        }
        renderLibrary();
      }
    });
    
    alert("¡Tu libro ahora es compartido! Código: " + docRef.id);
    renderManageBook();
  } catch (e) {
    console.error("Error al compartir el libro:", e);
    alert("No se pudo compartir el libro en este momento.");
  } finally {
    DOM.btnSaveBookTitle.disabled = false;
    DOM.btnSaveBookTitle.textContent = "Cambiar título";
  }
}

// Eliminar Libro
async function deleteActiveBook() {
  if (!activeBook) return;
  
  if (!confirm(`¿Estás seguro de que deseas eliminar "${activeBook.title}"? Esta acción no se puede deshacer.`)) {
    return;
  }
  
  if (activeBook.shared) {
    // Eliminar compartido
    const bookId = activeBook.id;
    removeSharedBookId(bookId);
    books = books.filter(b => b.id !== bookId);
    
    if (isOnline && db) {
      try {
        await db.collection('books').doc(bookId).delete();
      } catch (e) {
        console.error("Error al borrar de Firestore (tal vez no tengas permisos):", e);
      }
    }
  } else {
    // Eliminar local
    books = books.filter(b => b.id !== activeBook.id);
    saveLocalBooks();
  }
  
  activeBook = null;
  renderLibrary();
  showSection(DOM.sectionLibrary);
}

// === INTERFAZ 3: AGREGAR POEMA ===

function openAddPoemForm() {
  DOM.inputPoemTitle.value = '';
  DOM.inputPoemBody.value = '';
  // Recordar el último autor del usuario
  DOM.inputPoemAuthor.value = localStorage.getItem('last_poem_author') || '';
  
  showSection(DOM.sectionAddPoem);
}

async function savePoem() {
  const title = DOM.inputPoemTitle.value.trim() || 'Sin Título';
  const body = DOM.inputPoemBody.value.trim();
  const author = DOM.inputPoemAuthor.value.trim() || 'Anónimo';
  
  if (!body) {
    alert("El contenido del poema no puede estar vacío.");
    return;
  }
  
  // Guardar nombre del autor localmente para conveniencia
  localStorage.setItem('last_poem_author', author);
  
  const newPoem = {
    id: 'poem-' + Date.now() + '-' + Math.floor(Math.random()*1000),
    title: title,
    body: body,
    author: author,
    createdAt: new Date().toISOString()
  };
  
  const updatedPoems = [...(activeBook.poems || []), newPoem];
  
  DOM.btnSavePoemAction.disabled = true;
  DOM.btnSavePoemAction.innerHTML = `<span class="spinner"></span> Subiendo...`;
  
  try {
    await saveBookDetails({ poems: updatedPoems });
    showSection(DOM.sectionManageBook);
  } catch (e) {
    console.error("Error al subir el poema:", e);
    alert("No se pudo agregar el poema.");
  } finally {
    DOM.btnSavePoemAction.disabled = false;
    DOM.btnSavePoemAction.textContent = "Subir Poema";
  }
}

// === LECTOR DE LIBRO 3D ===

function openBookReader() {
  if (!activeBook) return;
  
  readerOpen = true;
  currentSheet = 0;
  
  renderReaderPages();
  DOM.readerOverlay.classList.add('active');
}

function renderReaderPages() {
  const book = activeBook;
  DOM.book3dPages.innerHTML = '';
  
  // Lista de contenidos
  const pagesContent = [];
  
  // Página de presentación (Interior de la portada delantera)
  pagesContent.push({
    type: 'title-page',
    title: book.title,
    author: book.author || 'Varios Autores'
  });
  
  // Poemas
  const poems = book.poems || [];
  poems.forEach((poem, idx) => {
    pagesContent.push({
      type: 'poem',
      title: poem.title,
      body: poem.body,
      author: poem.author,
      number: idx + 1
    });
  });
  
  // Crear Hojas (Sheets)
  // Cada hoja tiene una cara delantera (front) y una cara trasera (back)
  // La hoja 0 es la PORTADA DELANTERA del libro
  const coverSheet = document.createElement('div');
  coverSheet.className = 'book-page-3d cover-page active-page';
  coverSheet.innerHTML = `
    <div class="page-face front">
      <img class="reader-cover-art" src="${book.cover}" alt="Portada" onerror="this.src='https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=387&auto=format&fit=crop'">
    </div>
    <div class="page-face back">
      <div class="poem-content-wrapper" style="justify-content: center; align-items: center; text-align: center; padding: 20px;">
        <h1 style="font-family: var(--font-poem); color: #3e3328; margin-bottom: 20px; font-size: 2rem; line-height: 1.3;">${book.title}</h1>
        <p style="font-family: var(--font-poem); font-style: italic; color: #7a6a58;">Colección de poemas</p>
        <div style="width: 40px; height: 1px; background: #e2d2be; margin: 30px 0;"></div>
        <p style="font-size: 0.9rem; color: #9a8a78;">Editor/Creador: ${book.author || 'Autor Anónimo'}</p>
      </div>
      <span class="page-number">i</span>
    </div>
  `;
  DOM.book3dPages.appendChild(coverSheet);
  
  // Hojas de poemas (comenzando de pagesContent[1] en adelante)
  const totalContentPages = pagesContent.length;
  let sIndex = 1;
  
  for (let i = 1; i < totalContentPages; i += 2) {
    const frontContent = pagesContent[i];
    const backContent = pagesContent[i + 1] || null;
    
    const sheet = document.createElement('div');
    sheet.className = 'book-page-3d';
    
    // Front page HTML
    let frontHTML = '';
    if (frontContent.type === 'poem') {
      frontHTML = `
        <div class="poem-content-wrapper">
          <h2 class="page-poem-title">${frontContent.title}</h2>
          <pre class="page-poem-body">${frontContent.body}</pre>
          <div class="page-poem-author">Por: ${frontContent.author}</div>
        </div>
        <span class="page-number">${i}</span>
      `;
    }
    
    // Back page HTML
    let backHTML = '';
    if (backContent) {
      if (backContent.type === 'poem') {
        backHTML = `
          <div class="poem-content-wrapper">
            <h2 class="page-poem-title">${backContent.title}</h2>
            <pre class="page-poem-body">${backContent.body}</pre>
            <div class="page-poem-author">Por: ${backContent.author}</div>
          </div>
          <span class="page-number">${i + 1}</span>
        `;
      }
    } else {
      // Página vacía final si el contenido es impar
      backHTML = `
        <div class="poem-content-wrapper" style="justify-content: center; align-items: center; color: #c0b0a0; font-style: italic;">
          <span>Fin del volumen</span>
        </div>
        <span class="page-number">${i + 1}</span>
      `;
    }
    
    sheet.innerHTML = `
      <div class="page-face front">${frontHTML}</div>
      <div class="page-face back">${backHTML}</div>
    `;
    
    DOM.book3dPages.appendChild(sheet);
    sIndex++;
  }
  
  // Contraportada final (Back Cover Sheet)
  const backCoverSheet = document.createElement('div');
  backCoverSheet.className = 'book-page-3d back-cover-page';
  backCoverSheet.innerHTML = `
    <div class="page-face front">
      <div class="poem-content-wrapper" style="justify-content: center; align-items: center; text-align: center; color: #7a6a58; padding: 20px;">
        <p style="font-family: var(--font-poem); font-style: italic; font-size: 1.1rem; line-height: 1.6;">"La poesía es la pintura del oído."</p>
        <p style="font-size: 0.8rem; margin-top: 15px; color: #9a8a78;">— Lope de Vega</p>
      </div>
    </div>
    <div class="page-face back" style="background-color: #6b1d1d;">
      <div class="reader-back-cover-art" style="background: radial-gradient(circle, #8d2e2e 0%, #4a1313 100%);"></div>
    </div>
  `;
  DOM.book3dPages.appendChild(backCoverSheet);
  
  // Actualizar referencias de hojas
  totalSheets = DOM.book3dPages.children.length;
  updateBook3DView();
}

function updateBook3DView() {
  const sheets = DOM.book3dPages.children;
  
  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i];
    
    // Rotar según el estado
    if (i < currentSheet) {
      sheet.classList.add('flipped');
      sheet.classList.remove('active-page');
    } else {
      sheet.classList.remove('flipped');
      if (i === currentSheet || (i === currentSheet - 1 && currentSheet > 0)) {
        sheet.classList.add('active-page');
      } else {
        sheet.classList.remove('active-page');
      }
    }
    
    // Z-Indexing matemático para apilamiento 3D correcto
    if (i < currentSheet) {
      sheet.style.zIndex = i;
    } else if (i === currentSheet) {
      sheet.style.zIndex = totalSheets; // El activo en la cima
    } else {
      sheet.style.zIndex = totalSheets - i;
    }
  }
  
  // Actualizar indicador de páginas e interactividad de botones
  if (currentSheet === 0) {
    DOM.readerPageIndicator.textContent = "Portada";
    DOM.btnPrevPage.disabled = true;
  } else if (currentSheet === totalSheets - 1) {
    DOM.readerPageIndicator.textContent = "Contraportada";
    DOM.btnNextPage.disabled = true;
  } else {
    DOM.readerPageIndicator.textContent = `Páginas ${currentSheet * 2 - 1} - ${currentSheet * 2}`;
    DOM.btnPrevPage.disabled = false;
    DOM.btnNextPage.disabled = false;
  }
  
  if (currentSheet > 0) DOM.btnPrevPage.disabled = false;
  if (currentSheet < totalSheets - 1) DOM.btnNextPage.disabled = false;
}

function turnNextPage() {
  if (currentSheet < totalSheets - 1) {
    currentSheet++;
    updateBook3DView();
  }
}

function turnPrevPage() {
  if (currentSheet > 0) {
    currentSheet--;
    updateBook3DView();
  }
}

// === DIÁLOGOS Y VENTANAS MODALES ===

function openModal(modal) {
  modal.classList.add('active');
}

function closeModal(modal) {
  modal.classList.remove('active');
}

// === LOGICA EVENTOS ===

function setupEventListeners() {
  // Navegación
  DOM.btnHeaderLogo.addEventListener('click', () => {
    activeBook = null;
    renderLibrary();
    showSection(DOM.sectionLibrary);
  });
  
  DOM.btnBackToLibrary.addEventListener('click', () => {
    activeBook = null;
    renderLibrary();
    showSection(DOM.sectionLibrary);
  });
  
  DOM.btnCancelPoem.addEventListener('click', () => showSection(DOM.sectionManageBook));
  DOM.btnCancelPoemAction.addEventListener('click', () => showSection(DOM.sectionManageBook));
  
  // Crear Libro Trigger
  DOM.btnCreateBook.addEventListener('click', () => {
    DOM.inputNewBookTitle.value = '';
    DOM.inputNewBookCoverPrompt.value = '';
    DOM.inputNewBookCoverFile.value = '';
    openModal(DOM.modalCreateBook);
  });
  
  DOM.cardAddBookTrigger.addEventListener('click', () => {
    DOM.inputNewBookTitle.value = '';
    DOM.inputNewBookCoverPrompt.value = '';
    DOM.inputNewBookCoverFile.value = '';
    openModal(DOM.modalCreateBook);
  });
  
  DOM.btnCloseCreateBookModal.addEventListener('click', () => closeModal(DOM.modalCreateBook));
  DOM.btnCancelCreateBook.addEventListener('click', () => closeModal(DOM.modalCreateBook));
  
  // Submit Crear Libro
  DOM.btnSubmitCreateBook.addEventListener('click', async () => {
    const customTitle = DOM.inputNewBookTitle.value.trim();
    const coverPrompt = DOM.inputNewBookCoverPrompt.value.trim();
    const coverFile = DOM.inputNewBookCoverFile.files[0];
    
    // Auto-generación de título
    let title = customTitle;
    if (!title) {
      const localCount = books.filter(b => !b.shared).length;
      title = `Libro ${localCount + 1}`;
    }
    
    DOM.btnSubmitCreateBook.disabled = true;
    DOM.btnSubmitCreateBook.innerHTML = `<span class="spinner"></span> Creando...`;
    
    let coverUrl = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=387&auto=format&fit=crop";
    
    try {
      if (coverFile) {
        coverUrl = await handleCoverImageUpload(coverFile);
      } else if (coverPrompt) {
        coverUrl = await generateCoverImageUrl(coverPrompt);
      }
      
      const newBook = {
        id: 'book-' + Date.now(),
        title: title,
        cover: coverUrl,
        author: localStorage.getItem('last_poem_author') || 'Autor Anónimo',
        poems: [],
        shared: false
      };
      
      books.push(newBook);
      saveLocalBooks();
      renderLibrary();
      closeModal(DOM.modalCreateBook);
      
      // Abrir el libro recién creado
      selectBook(newBook.id);
    } catch (e) {
      console.error(e);
      alert("Hubo un error al crear la portada. Inténtalo de nuevo.");
    } finally {
      DOM.btnSubmitCreateBook.disabled = false;
      DOM.btnSubmitCreateBook.textContent = "Crear Libro";
    }
  });
  
  // Agregar Libro Compartido Trigger
  DOM.btnAddSharedBook.addEventListener('click', () => {
    DOM.inputSharedCode.value = '';
    openModal(DOM.modalJoinShared);
  });
  
  DOM.btnCloseJoinModal.addEventListener('click', () => closeModal(DOM.modalJoinShared));
  DOM.btnCancelJoin.addEventListener('click', () => closeModal(DOM.modalJoinShared));
  
  DOM.btnSubmitJoin.addEventListener('click', async () => {
    const code = DOM.inputSharedCode.value.trim();
    if (!code) {
      alert("Por favor ingresa un código.");
      return;
    }
    
    if (!isOnline || !db) {
      alert("Para unirte a un libro compartido debes tener configurado Firebase en los Ajustes.");
      closeModal(DOM.modalJoinShared);
      openModal(DOM.modalSettings);
      return;
    }
    
    DOM.btnSubmitJoin.disabled = true;
    DOM.btnSubmitJoin.innerHTML = `<span class="spinner"></span> Buscando...`;
    
    try {
      const doc = await db.collection('books').doc(code).get();
      if (doc.exists) {
        addSharedBookId(code);
        closeModal(DOM.modalJoinShared);
        // Cargar libros de nuevo para inicializar la suscripción
        loadBooks();
        alert("¡Te has unido con éxito al libro compartido!");
      } else {
        alert("No se encontró ningún libro con ese código de invitación. Verifica que esté bien escrito.");
      }
    } catch (e) {
      console.error("Error al unirse al libro:", e);
      alert("Error de conexión al buscar el libro compartido.");
    } finally {
      DOM.btnSubmitJoin.disabled = false;
      DOM.btnSubmitJoin.textContent = "Unirse al libro";
    }
  });
  
  // Gestión de libro: Editar Título
  DOM.btnSaveBookTitle.addEventListener('click', async () => {
    const newTitle = DOM.inputEditBookTitle.value.trim();
    if (!newTitle) {
      alert("El título no puede estar vacío.");
      return;
    }
    await saveBookDetails({ title: newTitle });
    alert("¡Título actualizado!");
  });
  
  // Gestión de libro: Subida de Portada Local Trigger
  DOM.btnUploadCoverTrigger.addEventListener('click', () => DOM.inputEditBookCoverFile.click());
  
  DOM.inputEditBookCoverFile.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    DOM.btnUploadCoverTrigger.disabled = true;
    DOM.btnUploadCoverTrigger.innerHTML = `<span class="spinner"></span> Subiendo...`;
    
    try {
      const base64Img = await handleCoverImageUpload(file);
      await saveBookDetails({ cover: base64Img });
      alert("¡Portada actualizada!");
    } catch (err) {
      console.error(err);
      alert("No se pudo cargar la imagen.");
    } finally {
      DOM.btnUploadCoverTrigger.disabled = false;
      DOM.btnUploadCoverTrigger.textContent = "Subir desde dispositivo";
    }
  });
  
  // Gestión de libro: Generar Portada con IA
  DOM.btnGenerateCoverIa.addEventListener('click', async () => {
    const prompt = DOM.inputEditBookCoverPrompt.value.trim();
    if (!prompt) {
      alert("Por favor escribe una descripción para la portada.");
      return;
    }
    
    DOM.btnGenerateCoverIa.disabled = true;
    DOM.btnGenerateCoverIa.innerHTML = `<span class="spinner"></span> Generando...`;
    
    try {
      const coverUrl = await generateCoverImageUrl(prompt);
      await saveBookDetails({ cover: coverUrl });
      DOM.inputEditBookCoverPrompt.value = '';
      alert("¡Portada generada con éxito!");
    } catch (e) {
      console.error(e);
      alert("Error al generar la portada por IA.");
    } finally {
      DOM.btnGenerateCoverIa.disabled = false;
      DOM.btnGenerateCoverIa.textContent = "Generar portada con IA";
    }
  });
  
  // Gestión de libro: Compartir
  DOM.btnCopyShareCode.addEventListener('click', () => {
    navigator.clipboard.writeText(DOM.labelShareCode.textContent)
      .then(() => alert("Código copiado al portapapeles."))
      .catch(() => alert("No se pudo copiar el código automáticamente. Cópiarlo manualmente: " + DOM.labelShareCode.textContent));
  });
  
  // Compartir libro con un botón (si queremos convertirlo en compartido)
  
  // Agregar Poema Triggers
  DOM.btnAddPoemTrigger.addEventListener('click', openAddPoemForm);
  DOM.btnSavePoemAction.addEventListener('click', savePoem);
  
  // Generar título del poema con IA
  DOM.btnGeneratePoemTitleIa.addEventListener('click', async (e) => {
    e.preventDefault();
    const body = DOM.inputPoemBody.value.trim();
    if (!body) {
      alert("Primero escribe el contenido del poema en el cuadro de abajo, así la IA sabrá de qué trata.");
      return;
    }
    
    DOM.btnGeneratePoemTitleIa.disabled = true;
    DOM.btnGeneratePoemTitleIa.innerHTML = `<span class="spinner"></span> Pensando...`;
    
    const suggestedTitle = await generatePoemTitleWithIA(body);
    
    if (suggestedTitle) {
      DOM.inputPoemTitle.value = suggestedTitle;
    }
    
    DOM.btnGeneratePoemTitleIa.disabled = false;
    DOM.btnGeneratePoemTitleIa.textContent = "Generar título con IA";
  });
  
  // Lector de Libro
  DOM.btnReadBookTrigger.addEventListener('click', openBookReader);
  DOM.btnCloseReader.addEventListener('click', () => {
    readerOpen = false;
    DOM.readerOverlay.classList.remove('active');
  });
  
  // Lector navegación
  DOM.btnPrevPage.addEventListener('click', turnPrevPage);
  DOM.btnNextPage.addEventListener('click', turnNextPage);
  
  // Permitir pasar páginas haciendo clic directamente sobre el libro
  DOM.book3dPages.addEventListener('click', (e) => {
    const bookContainer = DOM.book3dPages.getBoundingClientRect();
    const clickX = e.clientX - bookContainer.left;
    const center = bookContainer.width / 2;
    
    // Si hace clic en la parte derecha del libro, avanza. En la izquierda, retrocede.
    if (clickX > center) {
      turnNextPage();
    } else {
      turnPrevPage();
    }
  });
  
  // Navegación por teclado para el lector
  document.addEventListener('keydown', (e) => {
    if (!readerOpen) return;
    if (e.key === 'ArrowRight') turnNextPage();
    if (e.key === 'ArrowLeft') turnPrevPage();
    if (e.key === 'Escape') {
      readerOpen = false;
      DOM.readerOverlay.classList.remove('active');
    }
  });

  // Ajustes Modal Trigger
  DOM.btnOpenSettings.addEventListener('click', () => {
    loadSettingsUIValues();
    openModal(DOM.modalSettings);
  });
  DOM.btnCloseSettings.addEventListener('click', () => closeModal(DOM.modalSettings));
  
  // Guardar Ajustes
  DOM.btnSaveSettings.addEventListener('click', () => {
    geminiApiKey = DOM.inputSettingsGeminiKey.value.trim();
    localStorage.setItem('gemini_api_key', geminiApiKey);
    
    const apiKey = DOM.fbApiKey.value.trim();
    const projectId = DOM.fbProjectId.value.trim();
    const authDomain = DOM.fbAuthDomain.value.trim();
    const appId = DOM.fbAppId.value.trim();
    
    if (apiKey && projectId) {
      firebaseConfig = { apiKey, projectId, authDomain, appId };
      localStorage.setItem('firebase_config', JSON.stringify(firebaseConfig));
      alert("Configuración guardada. La página se recargará para aplicar la sincronización.");
      window.location.reload();
    } else {
      localStorage.removeItem('firebase_config');
      firebaseConfig = null;
      alert("API Key y Proyecto guardados. Se ejecutará en Modo Local.");
      closeModal(DOM.modalSettings);
      window.location.reload();
    }
  });
  
  // Restablecer Ajustes
  DOM.btnClearSettings.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm("¿Deseas restablecer la app a Modo Local? Esto borrará las claves e iniciará sin conexión a la nube.")) {
      localStorage.removeItem('gemini_api_key');
      localStorage.removeItem('firebase_config');
      geminiApiKey = '';
      firebaseConfig = null;
      window.location.reload();
    }
  });
  
  // Eliminar Libro
  DOM.btnDeleteBook.addEventListener('click', deleteActiveBook);
  
  // Si queremos habilitar "Compartir libro" en Interface 2
  // Creamos la acción del botón de cambiar título como acción secundaria para compartir si el libro no está compartido aún.
  // Pero podemos agregar un botón explícito de "Compartir Libro" si es local.
  // Vamos a añadir lógica dinámica para cambiar el texto del botón si no está compartido
  DOM.btnSaveBookTitle.addEventListener('contextmenu', (e) => e.preventDefault()); // prevent right click context menu
  
  // Añadir un listener adicional si el libro no es compartido y se quiere habilitar
  // Creamos un botón dinámico para compartir
  const updateShareButtonUI = () => {
    let btnShare = document.getElementById('btn-make-shared-dynamic');
    if (!activeBook) return;
    
    if (!activeBook.shared) {
      if (!btnShare) {
        btnShare = document.createElement('button');
        btnShare.id = 'btn-make-shared-dynamic';
        btnShare.className = 'btn btn-primary';
        btnShare.style.marginTop = '10px';
        btnShare.style.width = '100%';
        btnShare.innerHTML = '👥 Compartir Libro en Línea';
        btnShare.addEventListener('click', shareActiveBook);
        DOM.groupShareBook.parentNode.insertBefore(btnShare, DOM.groupShareBook);
      }
      DOM.groupShareBook.style.display = 'none';
    } else {
      if (btnShare) btnShare.remove();
      DOM.groupShareBook.style.display = 'block';
    }
  };
  
  // Enganchar en renderManageBook
  const originalRenderManageBook = renderManageBook;
  renderManageBook = function() {
    originalRenderManageBook();
    updateShareButtonUI();
  };
  
  // CHAT WIDGET EVENTS
  DOM.btnToggleChat.addEventListener('click', () => {
    DOM.chatWindow.classList.toggle('active');
    scrollChatToBottom();
  });
  
  DOM.btnCloseChat.addEventListener('click', () => {
    DOM.chatWindow.classList.remove('active');
  });
  
  const sendChatMessageFlow = async () => {
    const text = DOM.inputChatMessage.value.trim();
    if (!text) return;
    
    // Agregar el mensaje del usuario a la pantalla
    appendChatMessage('user', text);
    DOM.inputChatMessage.value = '';
    
    // Crear burbuja de cargando
    const loadingBubble = appendChatMessage('assistant', `<span class="spinner" style="width: 15px; height: 15px; border-width: 1.5px;"></span> Pensando versos...`);
    
    const reply = await getPoeticAssistantResponse(text);
    
    // Eliminar burbuja de cargando y agregar respuesta real
    loadingBubble.remove();
    appendChatMessage('assistant', reply);
  };
  
  DOM.btnSendChatMessage.addEventListener('click', sendChatMessageFlow);
  DOM.inputChatMessage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendChatMessageFlow();
  });
}

function appendChatMessage(sender, text) {
  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${sender}`;
  bubble.innerHTML = text.replace(/\n/g, '<br>');
  
  DOM.chatMessagesContainer.appendChild(bubble);
  scrollChatToBottom();
  return bubble;
}

function scrollChatToBottom() {
  DOM.chatMessagesContainer.scrollTop = DOM.chatMessagesContainer.scrollHeight;
}

// === INICIALIZACIÓN ===
window.onload = initApp;
