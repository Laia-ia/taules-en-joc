/* Taules en joc · configuració del compte de família (Firebase).
   Mentre "firebase" sigui null, la web funciona com sempre, només en aquest aparell.
   Per activar-lo, segueix GUIA-NUVOL.md i enganxa aquí les dades de la teva app web
   de Firebase. No són contrasenyes: és normal que siguin visibles a la web. */
window.NUVOL_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyDngJP6CcNKOvyjRftlssB3o2LFw_RauOM',
    authDomain: 'taules-en-joc.firebaseapp.com',
    projectId: 'taules-en-joc',
    storageBucket: 'taules-en-joc.firebasestorage.app',
    messagingSenderId: '295235751474',
    appId: '1:295235751474:web:fc70d5882978d88d43762b'
  },

  // Qui és responsable de les dades i on s'hi pot escriure (surt a la pàgina de privacitat)
  responsable: 'Sebastià Caba',
  contacte: 'correuperaia@gmail.com'
};
