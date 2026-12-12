/* Taules en joc · configuració del compte de família (Firebase).
   Mentre "firebase" sigui null, la web funciona com sempre, només en aquest aparell.
   Per activar-lo, segueix GUIA-NUVOL.md i enganxa aquí les dades de la teva app web
   de Firebase. No són contrasenyes: és normal que siguin visibles a la web. */
window.NUVOL_CONFIG = {
  firebase: null,
  /* Exemple:
  firebase: {
    apiKey: '...',
    authDomain: 'el-teu-projecte.firebaseapp.com',
    projectId: 'el-teu-projecte',
    storageBucket: 'el-teu-projecte.firebasestorage.app',
    messagingSenderId: '...',
    appId: '...'
  },
  */

  // Qui és responsable de les dades i on s'hi pot escriure (surt a la pàgina de privacitat)
  responsable: '',
  contacte: ''
};
