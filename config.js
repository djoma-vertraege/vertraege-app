/* Einstellungen der Vertrags-App.
   clientId: „Anwendungs-ID (Client)“ aus der Azure-App-Registrierung. Leer = Vorschau-Modus am PC (liest ../cockpit/daten.js).
   ordnerPfad: Pfad des Projektordners in deinem OneDrive (ab der OneDrive-Wurzel).
   ordnerName: Name des Ordners – damit findet die App ihn auch, wenn er mit dir geteilt wurde. */
window.APP_CONFIG = {
  clientId: '21d11d8a-2072-4a82-ad61-ee60a1e1b924',
  authority: 'https://login.microsoftonline.com/consumers',
  ordnerPfad: 'Dokumente/Ordnerstruktur mit Claude',
  ordnerName: 'Ordnerstruktur mit Claude'
};
