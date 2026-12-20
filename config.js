// Configurazione di Firebase (console Firebase → Impostazioni progetto → Le tue app → Configurazione).
// Non è un segreto: identifica il progetto, i permessi li decidono le regole in firestore.rules.
const FIREBASE = {
  apiKey: 'AIzaSyDxY7nDQuW8egOGXL-T0JKhp3w53GPqzp8',
  authDomain: 'basket-stats-pass-roma.firebaseapp.com',
  projectId: 'basket-stats-pass-roma',
  storageBucket: 'basket-stats-pass-roma.firebasestorage.app',
  messagingSenderId: '880690343275',
  appId: '1:880690343275:web:1725e4ded675aa1310f02e',
};
// Account Google dell'amministratore (codice in scheda Squadra dopo «Entra con Google»): l'unico che corregge le partite finite.
// Deve essere lo stesso scritto in firestore.rules.
const ADMIN_UID = 'Np0P8IvCEsUqILbfqhNvs7peOT62';
