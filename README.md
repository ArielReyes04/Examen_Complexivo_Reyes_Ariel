# Proyecto Complejo de Arquitectura - Instrucciones de Despliegue

Este documento contiene las instrucciones necesarias para levantar los entornos de Backend y Frontend del proyecto.

## 3. Backend

El backend se divide en tres microservicios distintos. Debes iniciar cada uno en terminales separadas.

### Requisitos previos
- **Java 17 o superior** y **Maven** (para el servicio `usuarios`).
- **Node.js** (versión 18+ recomendada) y **npm** (para `partidos` y `reservas`).

### 3.1. Microservicio de Usuarios (Spring Boot)
Este microservicio está desarrollado en Java usando Spring Boot.

1. Abre una terminal y navega al directorio del microservicio:
   ```bash
   cd "3. Backend/usuarios"
   ```
2. Ejecuta la aplicación usando Maven:
   ```bash
   mvn clean spring-boot:run
   ```
   *(Alternativamente, puedes usar `./mvnw clean spring-boot:run` si no tienes Maven instalado globalmente).*

### 3.2. Microservicio de Partidos (NestJS)
Este microservicio está desarrollado en Node.js usando NestJS.

1. Abre una nueva terminal y navega al directorio del microservicio:
   ```bash
   cd "3. Backend/partidos"
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Inicia el servidor (en modo desarrollo):
   ```bash
   nest start
   ```

### 3.3. Microservicio de Reservas (NestJS)
Este microservicio también está desarrollado en Node.js usando NestJS.

1. Abre una nueva terminal y navega al directorio del microservicio:
   ```bash
   cd "3. Backend/reservas"
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Inicia el servidor (en modo desarrollo):
   ```bash
   nest start
   ```

---

## 4. Frontend

El frontend está desarrollado con React y Vite.

### Requisitos previos
- **Node.js** (versión 18+ recomendada) y **npm**.

### Pasos de Despliegue

1. Abre una nueva terminal y navega al directorio del frontend:
   ```bash
   cd "4. Frontend"
   ```
2. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```
3. Inicia el servidor de desarrollo de Vite:
   ```bash
   npm run dev
   ```
4. Abre tu navegador web e ingresa a la URL que indica la terminal (por defecto, suele ser `http://localhost:5173`).
