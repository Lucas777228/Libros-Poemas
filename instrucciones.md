# Instrucciones para desarrollar una página web de libros de poemas

## Objetivo

Desarrollar una página web que permita a los usuarios crear, administrar, compartir y leer libros de poemas de forma sencilla e intuitiva.

---

# Interfaz 1: Biblioteca de libros (Imagen 1)

Esta será la pantalla principal de la aplicación.

## Funciones

### 1. Mostrar libros

* Mostrar todos los libros creados por el usuario.
* Cada libro debe mostrar al menos:

  * Portada.
  * Título.

### 2. Crear un nuevo libro

Al presionar **"Crear libro"**, aparecerá un formulario con las siguientes opciones:

#### Título

* El usuario puede escribir un título personalizado.
* Si lo deja vacío, el sistema asignará automáticamente un nombre como:

  * Libro 1
  * Libro 2
  * Libro 3
  * etc.

#### Portada

El usuario podrá elegir entre:

* Subir una imagen desde su dispositivo.
* Generar una portada mediante IA.

Una vez completado el formulario, el libro se agregará automáticamente a la biblioteca.

---

### 3. Agregar un libro compartido

Debe existir una opción llamada **"Agregar libro compartido"**.

El usuario podrá ingresar un código de invitación para acceder a un libro compartido.

Características:

* Todos los usuarios que tengan acceso verán exactamente el mismo libro.
* Cualquier cambio realizado por un usuario (agregar poemas, cambiar portada, modificar título, etc.) se actualizará automáticamente para todos los participantes.

---

# Interfaz 2: Gestión del libro (Imagen 2)

Al seleccionar un libro desde la biblioteca, se abrirá una segunda interfaz.

## Distribución

### Centro

Mostrar el libro cerrado en el centro de la pantalla.

Al hacer clic sobre él, se abrirá para leer su contenido.

---

### Lado izquierdo

Debe existir un botón:

**Agregar poema**

Al presionarlo se abrirá la interfaz de creación de poemas (Imagen 3).

---

### Lado derecho

Deben existir las siguientes opciones:

## Cambiar título

Permite modificar el nombre del libro.

---

## Cambiar portada

Debe permitir:

* Subir una imagen desde el dispositivo.
* Generar una nueva portada mediante IA.

---

## Asistente de IA especializado en poemas

Debe existir un chat con IA que:

* Esté especializado exclusivamente en poesía.
* Ayude a escribir, corregir o mejorar poemas.
* No guarde el historial de conversaciones.

---

## Compartir libro

Esta opción es obligatoria.

Debe generar un código único para compartir el libro.

Los usuarios que ingresen ese código podrán:

* Acceder al libro.
* Agregar poemas.
* Modificar el contenido según los permisos definidos.
* Ver todos los cambios en tiempo real.

---

# Interfaz 3: Agregar poema (Imagen 3)

Al presionar **"Agregar poema"** aparecerá un formulario.

## Campos

### Título del poema

Campo para escribir el título.

Debe incluir un botón:

**Generar título con IA**

Esta IA analizará el contenido del poema y propondrá automáticamente un título adecuado.

---

### Poema

Campo de texto grande donde el usuario escribirá el poema.

---

### Autor

Campo para ingresar el nombre del autor del poema.

---

# Lectura del libro

Al hacer clic sobre el libro en la Interfaz 2, este deberá abrirse con una animación similar a un libro real.

Características:

* Mostrar páginas dobles como un libro físico.
* Permitir pasar páginas.
* Cada poema se colocará automáticamente en las páginas del libro.
* Cada poema debe incluir:

  * Título.
  * Contenido.
  * Nombre del autor.
* Los poemas se organizarán en el orden en que fueron agregados.

---

# Funciones de IA

La aplicación debe incluir las siguientes herramientas de inteligencia artificial:

1. Generar portadas para los libros.
2. Generar automáticamente títulos para poemas.
3. Asistente especializado en poesía para ayudar al usuario a escribir o mejorar poemas.
4. El asistente no debe almacenar el historial de conversaciones.

---

# Sincronización

Todos los libros compartidos deben sincronizarse en tiempo real.

Esto significa que:

* Si un usuario agrega un poema, todos los demás lo verán inmediatamente.
* Si cambia el título del libro, todos verán el cambio.
* Si cambia la portada, todos recibirán la actualización.
* Todos los usuarios trabajarán siempre sobre la misma versión del libro.

---

# Experiencia de usuario

La interfaz debe ser moderna, elegante y fácil de usar.

Se recomienda:

* Animaciones suaves.
* Diseño limpio.
* Apariencia similar a una biblioteca de libros.
* La lectura del libro debe sentirse como abrir un libro físico, con efecto de paso de páginas.
