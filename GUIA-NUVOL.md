# Guia: activar el compte de família (Firebase)

Amb aquests passos, les famílies poden crear un compte (només els adults) i el progrés de cada
infant es guarda al núvol per continuar des de qualsevol aparell. Es fa una sola vegada i és
gratuït (pla **Spark** de Firebase, sense targeta). Calen uns 10-15 minuts.

Mentre no ho facis, la web funciona igual que abans, tot en l'aparell.

> Els noms dels menús de Firebase canvien de tant en tant. Si alguna cosa no és exactament
> igual, busca l'opció amb un nom semblant.

## 1. Crea el projecte
1. Entra a <https://console.firebase.google.com> amb el teu compte de Google.
2. **Crea un projecte** (per exemple, `taules-en-joc`).
3. Quan pregunti per **Google Analytics**, desactiva'l (no cal i així no es recullen més dades).
4. No afegeixis cap targeta: el pla gratuït (Spark) és suficient.

## 2. Activa l'inici de sessió
1. Al menú de l'esquerra: **Seguretat** (en castellà *Seguridad*, en anglès *Security*) → **Authentication** → **Comença** (*Comenzar* / *Get started*).
2. Pestanya **Mètode d'inici de sessió** (Sign-in method):
   - Activa **Correu electrònic/contrasenya** (Email/Password). Només el primer interruptor.
   - Activa **Google** i tria el teu correu com a correu d'assistència.
3. Opcional: a **Plantilles** (Templates), canvia l'idioma dels correus a català.

## 3. Autoritza l'adreça de la web
1. A **Authentication** → **Configuració** (Settings) → **Dominis autoritzats** (Authorized domains).
2. Afegeix `laia-ia.github.io`.

## 4. Crea la base de dades i posa-hi les regles
1. Al menú: **Bases de dades i emmagatzematge** (*Bases de datos y almacenamiento* / *Databases & Storage*) → **Firestore** → **Crea una base de dades**.
2. Edició **Standard**. Ubicació: una d'Europa, per exemple **eur3 (Europe)** o **europe-west1 (Bèlgica)**.
   Aquesta tria no es pot canviar després.
3. Comença en **mode de producció**.
4. Ves a la pestanya **Regles** (Rules), esborra el que hi ha, enganxa tot el contingut del fitxer
   [`firestore.rules`](firestore.rules) d'aquest repositori i prem **Publica**.
   Més endavant es publiquen soles: mira «Publicació automàtica de les regles» al final.

## 5. Registra la web i copia la configuració
1. Menú de l'esquerra: **Configuració** ⚙️ (*Configuración* / *Settings*) → **Configuració del projecte** → pestanya **General** → baixa fins a **Les teves apps** (*Tus apps*) → icona web `</>`.
2. Posa-hi un nom (per exemple, `web`). **No** cal marcar Firebase Hosting.
3. Et mostrarà un bloc `firebaseConfig` amb `apiKey`, `authDomain`, `projectId`, etc.
4. Copia aquests valors al fitxer [`js/nuvol-config.js`](js/nuvol-config.js), dins de `firebase: { ... }`,
   o bé passa'ls a Claude perquè ho faci. No són contrasenyes: és normal que es vegin a la web.
   La seguretat la donen les regles del pas 4.

## 6. Omple el responsable de les dades
Al mateix fitxer `js/nuvol-config.js`, escriu `responsable` (el teu nom o el del projecte) i
`contacte` (un correu). Surten a la pàgina de privacitat (`privacitat.html`).

## 7. Prova-ho
1. Obre la web publicada → 👪 Zona de pares → **Compte de família** → crea el compte.
2. En un altre mòbil, obre la web, ves a la zona de pares i entra amb el mateix correu.
   Hi apareixeran els mateixos infants. Si ja hi havia un infant amb el mateix nom, es combinen.

## Bo de saber
- **Cost:** el pla Spark permet 1 GB de dades, 50.000 lectures i 20.000 escriptures al dia.
  Cada infant ocupa pocs KB i cada sincronització són poques lectures. N'hi ha per a moltes famílies.
- **Opcional, més seguretat:** a Google Cloud Console → APIs i serveis → Credencials, pots limitar
  la clau `apiKey` perquè només funcioni des de `https://laia-ia.github.io/*`.
- **Esborrar dades:** cada família pot esborrar el seu compte i totes les dades des de la zona de pares.
  També pots veure i esborrar usuaris des de la consola (Authentication i Firestore).

## Publicació automàtica de les regles
Les regles de Firestore són **úniques per a tot el projecte** de Firebase, que comparteixen
Taules en joc i Aprenem amb jocs 1r. Per això només aquest repositori les publica: el fitxer
[`firestore.rules`](firestore.rules) d'aquí inclou les regles de tots els portals.

Quan un canvi de `firestore.rules` entra a `main`, GitHub Actions
([`.github/workflows/regles-firebase.yml`](.github/workflows/regles-firebase.yml)) les comprova i
les publica sol. En un PR només les comprova. També es pot llançar a mà des de la pestanya
**Actions** → **Regles de Firebase** → **Run workflow**.

Necessita un compte de servei que **només** pot canviar regles (no pot llegir les dades de ningú):
1. A [Google Cloud Console → Comptes de servei](https://console.cloud.google.com/iam-admin/serviceaccounts?project=taules-en-joc)
   → **Crea un compte de servei**, nom `publica-regles`.
2. Rol: **Firebase Rules Admin** (*Administrador de reglas de Firebase*). Cap altre.
3. Obre el compte → pestanya **Claus** → **Afegeix una clau** → **Crea una clau nova** → **JSON**.
   Es baixa un fitxer `.json`.
4. A GitHub, en aquest repositori: **Settings** → **Secrets and variables** → **Actions** →
   **New repository secret**. Nom: `FIREBASE_REGLES_CLAU`. Valor: tot el contingut del fitxer `.json`.
5. Esborra el fitxer `.json` de l'ordinador. Si mai cal, el pots anul·lar a la pestanya **Claus**.
